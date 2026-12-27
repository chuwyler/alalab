/* Interface translations. Add keys for each new demonstration here. */
(function(root){
  "use strict";
  const messages={
    de:{
      description:"Interaktive Demonstrationen zur linearen Algebra.",
      skip:"Zur Demonstration springen", home:"ALA Lab – Startseite", language:"Sprache",
      chapters:"Kapitel", chapter:"Kapitel", demo:"Demonstration", available:"Demonstrationen verfügbar",
      footer:"Interaktive Demonstrationen", empty:"In diesem Kapitel gibt es noch keine Demonstrationen.",
      explore:"Kapitel 9 entdecken", title:"Singulärwertzerlegung",
      intro:'Entdecken Sie, wie eine reelle 2 × 2-Matrix die Einheitskreisscheibe transformiert. Folgen Sie der direkten Abbildung <span class="math">A</span> oder den drei äquivalenten Schritten <span class="math">Vᵀ → Σ → U</span>.',
      controls:"Matrix-Eingabe", input:"Eingabematrix", edit:"Einträge ändern", row:"Matrixzeile", column:"Spalte",
      preset:"Matrix auswählen", presets:["Beispiel","Einheitsmatrix","Drehung","Scherung","Spiegelung","Rang eins","Nullmatrix"],
      error:"Geben Sie vier endliche Zahlen zwischen −100 und 100 ein. Die letzte gültige Matrix bleibt dargestellt.",
      geometry:"Geometrische Interpretation", compare:"Vergleichen Sie die direkte Abbildung mit ihrer Zerlegung.",
      shared:"Gemeinsame Achsenskalierung", start:"1. Ausgangspunkt", unit:"Einheitskreis",
      final:"4. Ergebnis", finalNote:"A angewendet auf die Einheitskreisscheibe",
      reorient:"2. Neu ausrichten", stretch:"3. Strecken", plot:"Koordinatendiagramm",
      disk:"Transformierte Einheitskreisscheibe", image1:"Bild von e₁", image2:"Bild von e₂",
      axes:"Singulärachsen (σ₁, σ₂)", sharedNote:"Alle Diagramme verwenden dieselbe Skalierung. Längen sind direkt vergleichbar.",
      independentNote:"Jedes Diagramm wird separat skaliert. Vergleichen Sie Koordinaten statt Bildschirmlängen.",
      factorization:"Matrixzerlegung", original:"Originalmatrix", orthogonal:"Orthogonal", diagonal:"Nichtnegative Diagonale",
      rank:"Numerischer Rang", rounding:"Die Faktoren sind für die Anzeige gerundet. Bei gleichen oder verschwindenden Singulärwerten sind die Faktoren nicht eindeutig.",
      rank0:"Beide Singulärwerte sind null: Die Kreisscheibe wird auf einen Punkt abgebildet.",
      rank1:"Der zweite Singulärwert ist null oder numerisch vernachlässigbar: Die Kreisscheibe wird in dieser Skalierung auf eine Strecke abgebildet.",
      reflection:"Die Determinante ist negativ: Die Abbildung kehrt die Orientierung um. Die Singulärwerte sind die Längen der Haupt­halbachsen der Ellipse.",
      general:"Die Singulärwerte sind die Längen der Haupt­halbachsen der Ellipse. Die orthogonalen Faktoren erhalten Längen und Winkel.",
      transformed1:"Bild von e₁", transformed2:"Bild von e₂"
    },
    en:{
      description:"Interactive linear algebra demonstrations for students.",
      skip:"Skip to demonstration", home:"ALA Lab home", language:"Language",
      chapters:"Chapters", chapter:"Chapter", demo:"Demonstration", available:"Demonstrations available",
      footer:"Interactive demonstrations", empty:"No demonstrations have been added to this chapter yet.",
      explore:"Explore Chapter 9", title:"Singular value decomposition",
      intro:'Explore how any real 2 × 2 matrix transforms the unit disk. Follow the direct transformation <span class="math">A</span>, or the three equivalent steps <span class="math">Vᵀ → Σ → U</span>.',
      controls:"Matrix controls", input:"Input matrix", edit:"Edit any entry", row:"Matrix row", column:"column",
      preset:"Try a matrix", presets:["Example","Identity","Rotation","Shear","Reflection","Rank one","Zero"],
      error:"Enter four finite numbers between −100 and 100. Showing the last valid matrix.",
      geometry:"Geometric interpretation", compare:"Compare the direct map with its factorization.",
      shared:"Use shared axis scale", start:"1. Start", unit:"Unit circle",
      final:"4. Final", finalNote:"A applied to the unit disk", reorient:"2. Reorient", stretch:"3. Stretch", plot:"coordinate plot",
      disk:"Transformed unit disk", image1:"Image of e₁", image2:"Image of e₂", axes:"Singular axes (σ₁, σ₂)",
      sharedNote:"All plots use the same scale, so lengths are directly comparable.",
      independentNote:"Each plot scales independently; compare coordinates rather than on-screen lengths.",
      factorization:"Matrix factorization", original:"Original", orthogonal:"Orthogonal", diagonal:"Nonnegative diagonal",
      rank:"Numerical rank", rounding:"Factors are rounded for display. When singular values coincide or vanish, the SVD factors are not unique.",
      rank0:"Both singular values vanish: the disk collapses to a point.",
      rank1:"The second singular value is zero or numerically negligible: the disk collapses to a line at this scale.",
      reflection:"The determinant is negative: the map reverses orientation. The singular values are the lengths of the ellipse's principal semiaxes.",
      general:"The singular values are the lengths of the ellipse’s principal semiaxes. The orthogonal factors preserve lengths and angles.",
      transformed1:"Image of e₁", transformed2:"Image of e₂"
    }
  };
  const api={messages,get:lang=>messages[lang]||messages.de};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.I18N=api;
})(typeof globalThis!=="undefined"?globalThis:this);
