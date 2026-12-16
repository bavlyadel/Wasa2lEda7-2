/* v32: تأكيد قبل الحذف في الأماكن اللي كانت بتحذف بضغطة واحدة (شكاوى، طلبات التقديم، ملاحظات الطلبات، أرقام المسؤولين) */
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-cx],[data-yx],[data-nd],[data-delc]');
  if(!b||b.dataset.xok||b.dataset.ea)return;
  const what=b.matches('[data-cx]')?'الشكوى/الاقتراح':b.matches('[data-yx]')?'طلب التقديم':b.matches('[data-nd]')?'الملاحظة':'رقم المسؤول';
  if(!confirm('متأكد إنك عايز تحذف '+what+'؟ الحذف نهائي.')){e.stopImmediatePropagation();e.preventDefault()}
},true);
