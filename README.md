# Linear Algebra Lab

A static, browser-based collection of interactive linear algebra demonstrations.
Nine chapter links are present. The interface defaults to German (Deutsch), with an English option under the supplied ALA Lab logo. Language preference is saved in the browser; current demonstration values survive language changes. Chapter 1 demonstrates eigenvalues, eigenspaces and real eigendirections; Chapter 4 demonstrates the four fundamental subspaces of a real 2×2 matrix; Chapter 7 demonstrates the spectral norm and ℓp unit circles; Chapter 9 demonstrates singular value decomposition (SVD).

## Publish via GitHub Pages

1. Create an empty public repository on GitHub (for example, `linear-algebra-lab`).
2. Extract this archive and copy the **contents** of the `linear-algebra-lab`
   folder into the repository root. The root should contain `index.html`,
   `css/` and `js/`.
3. Commit and push to the `main` branch (or use GitHub's Upload files interface).
4. Open the repository's **Settings → Pages**. Under Build and deployment,
   choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. Once GitHub reports the deployment complete, open the published link.
   It normally looks like `https://YOUR-USERNAME.github.io/linear-algebra-lab/`.

No build process, external libraries, API keys, backend, or hosting service
beyond GitHub Pages is required. Keep the directory structure intact. All assets
use relative paths, so deploying under a repository subpath works.

## Local development

Open `index.html` directly in a modern browser, or run:

```bash
python3 -m http.server 8000
```

from the folder and visit http://localhost:8000. To run the numerical tests
with Node.js installed:

```bash
node tests/svd.test.cjs
node tests/i18n.test.cjs
node tests/subspaces.test.cjs
node tests/eigenvectors.test.cjs
node tests/spectral-norm.test.cjs
node tests/lp-unit-circle.test.cjs
```

## Project structure

```
index.html             Shared app shell
css/style.css          Shared styles and responsive layout
assets/ALA_Lab.webp    Supplied logo (original image)
js/app.js              Chapter registry, language switch and hash-based navigation
js/i18n.js             German and English interface translations
js/linalg.js           Reusable 2×2 matrix operations and real SVD
js/demos/eigenvectors.js Chapter 1 eigenvalues and eigenspaces
js/demos/subspaces.js  Chapter 4 fundamental subspaces
js/demos/spectral-norm.js Chapter 7 spectral norm
js/demos/lp-unit-circle.js Chapter 7 ℓp unit circles
js/demos/svd.js        Chapter 9 demonstration and SVG plots
tests/svd.test.cjs     Numerical regression tests
tests/i18n.test.cjs    Bilingual interface/state regression checks
tests/subspaces.test.cjs  Subspace mathematics and interface checks
tests/eigenvectors.test.cjs Eigenproblem mathematics and interaction checks
tests/spectral-norm.test.cjs Spectral norm and exploration checks
tests/lp-unit-circle.test.cjs ℓp boundary and interface checks
.nojekyll              Serve static files without Jekyll processing
```

## Add another demonstration

Create a script under `js/demos/`, exposing a mount function such as
`window.Demos.myDemo = function(root) { ... }`. Include it in `index.html` before
`app.js`. Register it in `js/app.js`, for example:

```js
chapters[0].demos.push({
  id: "vector-addition",
  titleKey: "vectorAddition",
  mount: window.Demos.myDemo
});
```

A chapter can have multiple demonstrations, and each gets a hash-based URL. Add matching German and English keys (for example vectorAddition) to js/i18n.js and use the mount signature (root, translations, state) for new demonstrations.
Chapters 1–9 use the titles of the course script, *Anwendungen der linearen Algebra in der Data Science* (Cédric Huwyler, Version 2026, last update 24 August 2026). Chapters 2–3, 5–6 and 8 do not yet contain demonstrations. German mathematical terms and notation follow sections 1.1–1.2, 4.1–4.3, 7.1.4, 7.2.2, 9.2, 9.6 and 9.7; the supplied PDF is not redistributed.

## SVD demonstration

The input matrix A is decomposed into A = U Σ Vᵀ. The plots show the unit
disk, its image under Vᵀ, its image under ΣVᵀ, and the final image under A.
Pink and gold arrows track the original standard basis vectors.
Dashed navy lines show principal axes after scaling and after the final map.
The scale is shared by default to support visual comparison. The zero matrix
and singular matrices are supported. Input values are limited to ±100 for the
educational interface. Matrix factors are rounded for display; calculations
use full floating-point precision. Reported rank is numerical, using a relative
threshold of 10⁻¹⁰. The factors can be non-unique.

## Fundamental subspaces (Chapter 4)

Two coordinate systems show the kernel in the domain and image in the codomain. Optional overlays show the row space and left null space, respectively. Each space is shown as a point, line or plane with a rounded orthonormal basis and dimension. The rank–nullity theorem is evaluated live. Numerical rank uses the same relative 10⁻¹⁰ cutoff as Chapter 9.

## Eigenvalues and eigenvectors (Chapter 1)

The combined vector field displays the directions of v (magenta, dashed) and Av (blue) at the grid point v. All nonzero field arrows have the same display length, so only directions are compared; dots denote zero vectors. The draggable vector exploration below retains a common magnitude scale. The toggle reveals real eigenspaces using highlighted lines or a shaded plane, plus their bases. Drag the unit vector in the exploration plot or use its angle slider. The eigenvalue spectrum and algebraic and geometric multiplicities use the lecture notation. Complex eigenvalues are shown as conjugates; their multiplicities are over ℂ, not real eigenspaces.

## Spectral norm (Chapter 7)

The Euclidean unit circle and its image under A appear at a shared coordinate scale. A dashed magenta arrow identifies a maximizing unit vector and a gold arrow identifies its image, of length ||A||₂. The symmetric product AᵀA, its largest eigenvalue μ_max and σ₁ are displayed. An optional angle slider and pointer interaction compare any unit vector with the maximum.

## ℓp unit circles (Chapter 7)

The slider spans p = 0.1 to 10 in increments of 0.05, with a final stop for the exact maximum-norm limit p = ∞. The unit level set and interior are shown at a fixed scale. Below 1 the expression is explicitly marked as not a norm; the triangle inequality counterexample e₁ + e₂ and non-convex midpoint are computed and displayed live.
