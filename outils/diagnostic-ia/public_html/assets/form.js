(function(){
  // Limite de réponses (question 12 : 5 maximum)
  document.querySelectorAll('fieldset[data-max]').forEach(function(fs){
    var max=+fs.dataset.max, boxes=fs.querySelectorAll('input[type=checkbox]');
    function upd(){var n=fs.querySelectorAll('input[type=checkbox]:checked').length;
      boxes.forEach(function(b){b.disabled=!b.checked&&n>=max});fs.classList.toggle('full',n>=max)}
    boxes.forEach(function(b){b.addEventListener('change',upd)});upd();
  });
  // « Aucun usage » exclut « Personnel » et « Professionnel » sur la même ligne
  document.querySelectorAll('input[data-excl]').forEach(function(x){
    var row=x.closest('tr'); if(!row) return;
    row.querySelectorAll('input[type=checkbox]').forEach(function(b){
      b.addEventListener('change',function(){ if(!b.checked) return;
        row.querySelectorAll('input[type=checkbox]').forEach(function(o){ if(o!==b && (b.hasAttribute('data-excl')||o.hasAttribute('data-excl'))) o.checked=false; });
      });
    });
  });
  // Champ « précisez » visible seulement si « Autre » est coché
  document.querySelectorAll('fieldset.q').forEach(function(fs){
    var a=fs.querySelector('.autre'); if(!a) return;
    function upd(){var on=[].some.call(fs.querySelectorAll('input[data-other]'),function(i){return i.checked});
      if(!fs.querySelector('input[data-other]')){ // matrice : ligne « Autres »
        var rows=[].filter.call(fs.querySelectorAll('tbody tr'),function(r){return /^Autres?$/.test(r.querySelector('th').textContent.trim())});
        on=rows.some(function(r){return [].some.call(r.querySelectorAll('input'),function(i){return i.checked&&!i.hasAttribute('data-excl')})});
      }
      a.style.display=on||a.querySelector('input').value?'':'none'}
    fs.addEventListener('change',upd);upd();
  });
  // Évite l'envoi en double
  var f=document.querySelector('form.qform');
  if(f) f.addEventListener('submit',function(){var b=f.querySelector('button[type=submit]');setTimeout(function(){b.disabled=true;b.textContent='Envoi en cours…'},0)});
})();
