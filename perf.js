/* v32: تخفيف الحمل — المؤقتات السريعة (أقل من ٥ ثواني، وهي بتراقب الشاشة) بتبطّأ لمرة كل دقيقة لما التبويب يبقى مخفي أو الموبايل مقفول،
   وترجع بسرعتها العادية أول ما تفتح الموقع. ده بيوفّر بطارية ومعالج من غير ما يغيّر أي سلوك ظاهر. المؤقتات الطويلة (إشعارات/تذكيرات) ماتتأثرش. */
(function(){
const si=window.setInterval.bind(window);
window.setInterval=function(fn,ms){
  const a=[].slice.call(arguments,2);
  if(typeof fn!=='function'||!(ms<5000))return si.apply(window,arguments);
  let last=0;
  return si(function(){if(document.hidden){const n=Date.now();if(n-last<60000)return;last=n}return fn.apply(this,a)},ms);
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)window.dispatchEvent(new Event('x-visible'))});
})();
