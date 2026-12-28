"""Prepare exact grayscale intensity data and economy-SVD factors for the static demo.

Usage: python scripts/prepare_svd_image.py assets/svd-image/source.webp
Requires NumPy and Pillow. Format: pixels uint8, each factor record is
little-endian float32 [sigma, U[:, i], Vt[i, :]], 40 records per part.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

source = Path(sys.argv[1])
destination = source.parent
pixels = np.asarray(Image.open(source).convert("L"), dtype=np.uint8)
m, n = pixels.shape
U, s, Vt = np.linalg.svd(pixels.astype(np.float64), full_matrices=False)
pixels.tofile(destination / "pixels.bin")
records = np.column_stack((s, U.T, Vt)).astype("<f4")
for i, start in enumerate(range(0, len(s), 40)):
    records[start:start + 40].tofile(destination / f"factors-{i}.bin")
full = (U * s) @ Vt
assert np.max(np.abs(full - pixels)) < 1e-7
quantized = records[:, 1:1+m].T.astype(np.float64) @ (records[:, 0, None].astype(np.float64) * records[:, 1+m:])
assert np.max(np.abs(quantized - pixels)) < 0.01
print(f"{m} x {n}, {len(s)} ranks; max float32 reconstruction error {np.max(np.abs(quantized-pixels)):.6f}")
