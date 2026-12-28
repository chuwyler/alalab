/* Register additional demonstrations here as chapters are developed. */
(function(){
  "use strict";
  const chapters=Array.from({length:9},(_,i)=>({id:i+1,demos:[]}));
  chapters[0].demos.push({id:"eigenvectors",titleKey:"eigenTitle",mount:window.Demos.eigenvectors,state:{}});
  chapters[1].demos.push({id:"orthogonal-matrices",titleKey:"orthoTitle",mount:window.Demos.orthogonalMatrices,state:{}});
  chapters[2].demos.push({id:"covariance",titleKey:"covTitle",mount:window.Demos.covariance,state:{}},
    {id:"covariance-eigenvectors",titleKey:"covEigenTitle",mount:window.Demos.covarianceEigenvectors,state:{}},
    {id:"pca",titleKey:"pcaTitle",mount:window.Demos.pca,state:{}});
  chapters[3].demos.push({id:"subspaces",titleKey:"subspacesTitle",mount:window.Demos.subspaces,state:{}});
  chapters[4].demos.push({id:"ols-projection",titleKey:"olsTitle",mount:window.Demos.olsProjection,state:{}});
  chapters[6].demos.push({id:"spectral-norm",titleKey:"spectralTitle",mount:window.Demos.spectralNorm,state:{}});
  chapters[6].demos.push({id:"lp-unit-circle",titleKey:"lpTitle",mount:window.Demos.lpUnitCircle,state:{}});
  chapters[8].demos.push({id:"svd",titleKey:"title",navTitleKey:"geometry",mount:window.Demos.svd,state:{}});
  chapters[8].demos.push({id:"svd-image",titleKey:"tsvdTitle",mount:window.Demos.svdImage,state:{}});
  const nav=document.getElementById("chapters"), view=document.getElementById("view");
  const languageButtons=[...document.querySelectorAll("[data-lang]")];
  let lang="de";
  try{if(localStorage.getItem("ala-lab-language")==="en")lang="en";}catch{}
  let activeChapter=null;
  const label=(demo,t)=>t[demo.titleKey]||demo.title||demo.id;
  const chapterLabel=(chapter,t)=>t.chapterTitles[chapter.id-1];
  function currentChapter(){
    const match=location.hash.match(/^#chapter-([1-9])(?:\/([\w-]+))?$/);
    return {chapter:chapters[(match?Number(match[1]):9)-1],demoId:match?.[2]};
  }
  function render(){
    const t=window.I18N.get(lang);
    document.documentElement.lang=lang;
    document.querySelector('meta[name="description"]').content=t.description;
    document.getElementById("skip").textContent=t.skip;
    document.getElementById("brand").setAttribute("aria-label",t.home);
    document.getElementById("language-control").setAttribute("aria-label",t.language);
    document.getElementById("nav-title").textContent=t.chapters;
    nav.setAttribute("aria-label",t.chapters);
    languageButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===lang)));
    const {chapter,demoId}=currentChapter();
    const demo=chapter.demos.find(d=>d.id===demoId)||chapter.demos[0];
    nav.innerHTML=chapters.map(c=>'<div class="chapter-group"><a class="chapter-link '+(c.id===chapter.id?'active':'')+'" href="#chapter-'+c.id+'" '+(c.id===chapter.id?'aria-current="page"':'')+' aria-label="'+t.chapter+' '+c.id+': '+chapterLabel(c,t)+'"><span class="chapter-index">'+c.id+'</span><span class="chapter-name">'+chapterLabel(c,t)+'</span><span class="chapter-chevron" aria-hidden="true">›</span></a>'+(c.id===chapter.id?c.demos.map(d=>'<a class="demo-link '+(demo===d?'selected':'')+'" href="#chapter-'+c.id+'/'+d.id+'" '+(demo===d?'aria-current="location"':'')+'>'+(t[d.navTitleKey]||label(d,t))+'</a>').join(''):'')+'</div>').join('');
    const key=lang+':'+chapter.id+':'+(demo?.id||'');
    if(activeChapter===key)return;
    activeChapter=key;
    view.innerHTML='<div class="breadcrumb">'+t.chapter+' '+chapter.id+': '+chapterLabel(chapter,t)+(demo?' <span>/</span> '+t.demo+' '+(chapter.demos.indexOf(demo)+1):'')+'</div><div id="demo-view"></div>';
    const target=document.getElementById("demo-view");
    if(demo){demo.state ||= {};demo.mount(target,t,demo.state);}
    else target.innerHTML='<section class="empty"><h1>'+chapterLabel(chapter,t)+'</h1><p>'+t.empty+'</p><a class="primary-link" href="#chapter-9/svd">'+t.explore+' <span aria-hidden="true">→</span></a></section>';
    document.title=(demo?label(demo,t):chapterLabel(chapter,t))+' · ALA Lab';
  }
  languageButtons.forEach(button=>button.addEventListener("click",()=>{
    const chosen=button.dataset.lang;
    if(!["de","en"].includes(chosen)||chosen===lang)return;
    lang=chosen;
    try{localStorage.setItem("ala-lab-language",lang);}catch{}
    render();
  }));
  document.getElementById("skip").addEventListener("click",event=>{
    event.preventDefault();const main=document.getElementById("main");main.focus();main.scrollIntoView();
  });
  window.addEventListener('hashchange',render);
  render();
})();
