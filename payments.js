/* طرق الدفع على الإيصالات: كل دفعة بتتسجل بطريقة دفعها، وبيطلع ملخص تحصيل لكل طريقة.
   ملف صغير لوحده عشان يتحمّل بعد store.js في صفحات الإدارة والإيصال. */

const PAY_METHODS = [
  { key: 'cash', label: 'كاش' },
  { key: 'wallet', label: 'محفظة إلكترونية' },
  { key: 'instapay', label: 'إنستاباي' },
  { key: 'card', label: 'كارت / فيزا' },
  { key: 'bank', label: 'تحويل بنكي' }
];

function payMethodLabel(key) {
  const found = PAY_METHODS.find(function (method) {
    return method.key === key;
  });

  return found ? found.label : 'كاش';
}

/* بتحط طريقة الدفع على كل الإيصالات اللي اتولدت في الدفعة دي (payStudent ممكن يعمل أكتر من إيصال). */
function tagNewReceipts(data, fromIndex, method) {
  const rows = data.receipts || [];
  const key = method || 'cash';
  let tagged = 0;

  rows.forEach(function (receipt, index) {
    if (index < fromIndex) return;

    receipt.method = key;
    tagged += 1;
  });

  if (tagged) saveStore(data);

  return tagged;
}

/* ملخص التحصيل حسب طريقة الدفع: عدد الإيصالات والمبلغ، للشهر لو اتبعتله مفتاح شهر. */
function payMethodTotals(data, monthKeyValue) {
  const totals = {};

  PAY_METHODS.forEach(function (method) {
    totals[method.key] = { label: method.label, count: 0, amount: 0 };
  });

  (data.receipts || []).forEach(function (receipt) {
    if (monthKeyValue && String(receipt.at || '').slice(0, 7) !== monthKeyValue) return;

    const key = receipt.method && totals[receipt.method] ? receipt.method : 'cash';

    totals[key].count += 1;
    totals[key].amount += Number(receipt.amount) || 0;
  });

  return PAY_METHODS.map(function (method) {
    return totals[method.key];
  }).filter(function (row) {
    return row.count > 0;
  });
}

/* الحد الأدنى للدفعة الجزئية: صفر معناه مفيش حد أدنى. */
function minPartialPayment(data) {
  const value = Number(data && data.settings && data.settings.minPartial);
  return value > 0 ? value : 0;
}

/* دفعة أقل من المتبقي كله لازم تكون فوق الحد الأدنى، ودفعة المتبقي كله مسموحة دايمًا. */
function partialAllowed(data, amount, due) {
  const min = minPartialPayment(data);

  if (!min) return true;
  if (amount >= due) return true;

  return amount >= min;
}
