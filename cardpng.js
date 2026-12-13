/* رسم كارت الطالب على canvas في مكان واحد، عشان يتحمّل PNG من صفحة
   الكارت ومن كشف الحصة بنفس الشكل بالظبط. */

function cardCanvas(student, data) {
  const width = 720;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  const brand = '#0f4c46';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = brand;
  ctx.fillRect(0, 0, width, 190);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Cairo, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(data.centre.name, width / 2, 92);
  ctx.font = '26px Cairo, Tahoma, sans-serif';
  ctx.fillText(data.centre.phone, width / 2, 140);

  ctx.fillStyle = '#12212b';
  ctx.font = 'bold 52px Cairo, Tahoma, sans-serif';
  ctx.fillText(student.name, width / 2, 300);
  ctx.font = '30px Cairo, Tahoma, sans-serif';
  ctx.fillStyle = '#64778a';
  ctx.fillText(student.grade, width / 2, 352);

  const qr = document.createElement('canvas');
  drawQr(qr, codeOf(student), 8);

  const qrSize = 420;
  const qrX = (width - qrSize) / 2;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, qrX, 410, qrSize, qrSize);

  ctx.fillStyle = '#12212b';
  ctx.font = 'bold 40px Cairo, Tahoma, sans-serif';
  ctx.fillText(codeOf(student), width / 2, 900);

  ctx.fillStyle = '#64778a';
  ctx.font = '26px Cairo, Tahoma, sans-serif';
  ctx.fillText('اعرض الكارت ده على المسؤول عشان يسجل حضورك', width / 2, 960);
  ctx.fillText(data.centre.address, width / 2, 1010);

  return canvas;
}

function cardFileName(student) {
  return 'card-' + codeOf(student) + '.png';
}

function downloadCardPng(student, data) {
  const link = document.createElement('a');
  link.download = cardFileName(student);
  link.href = cardCanvas(student, data).toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/* مشاركة الكارت كصورة على واتساب من الموبايل لو المتصفح بيدعم ده،
   وإلا بينزّل الصورة. بيرجّع وعد بيتحل بـ 'shared' أو 'downloaded'. */
function shareCardPng(student, data) {
  const canvas = cardCanvas(student, data);

  return new Promise(function (resolve) {
    canvas.toBlob(function (blob) {
      if (!blob) {
        resolve('failed');
        return;
      }

      const file = new File([blob], cardFileName(student), { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'كارت ' + student.name })
          .then(function () { resolve('shared'); })
          .catch(function () { resolve('cancelled'); });
        return;
      }

      downloadCardPng(student, data);
      resolve('downloaded');
    }, 'image/png');
  });
}
