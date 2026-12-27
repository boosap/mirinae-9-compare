// Local scenario only. Do not persist balances or include them in shared URLs.
class HousingBudget extends HTMLElement {
  connectedCallback() {
    if (this.firstElementChild) return;
    const happy = this.dataset.plan === 'happy';
    const deposit = Number(this.dataset.deposit) / 10; // 천원 → 만원
    const rent = Number(this.dataset.rent || 0);
    const deferred = happy ? 0 : deposit * 0.30;
    const contract = Number((deposit * (happy ? 0.20 : 0.10)).toFixed(3));
    const due = deposit - deferred;
    const format = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '만원';
    const field = (name, title, value, limit) =>
      `<label>${title}<input type="number" inputmode="decimal" min="0" max="${limit}" step="any" name="${name}" value="${value}"></label>`;
    this.innerHTML = `<details class="sec-box">
      <summary>내 자금으로 계산하기 · 대표 ${Number(this.dataset.area)}㎡</summary>
      <div class="hb-fields">
        ${field('cash','투입할 현금 (만원)',Number(contract.toFixed(3)),1000000)}
        ${field('rate','대출 연이율 (%)',4,100)}
        ${field('fee','월 관리비 (만원)',Number(this.dataset.fee),1000)}
        ${field('target','월 예산 (만원)',100,10000)}
      </div>
      <output aria-live="polite"></output>
      <small>보증금 ${format(deposit)} · 계약금 ${happy ? '20%' : '10%'} 포함. ${happy ? '최대 전환 기준, 대출 최대 80%' : '은행 대출 최대 60%, SH 유예 30% 연 2.73%'} 가정. 대출 원금 상환·부대비용 제외. 입력값은 이 화면에서만 사용합니다.</small>
    </details>`;
    const fields = Array.from(this.querySelectorAll('input'));
    const output = this.querySelector('output');
    const update = () => {
      if (fields.some(f => !f.value || !f.validity.valid)) {
        output.textContent = '입력 범위를 확인해 주세요.';
        return;
      }
      const [cash, rate, fee, target] = fields.map(f => f.valueAsNumber);
      const contribution = Math.min(due, Math.max(contract, cash));
      const loan = Math.max(0, due - contribution);
      const interest = loan * rate / 1200 + deferred * 0.0273 / 12;
      const monthly = rent + fee + interest;
      output.innerHTML = `<b>월 ${format(monthly)} · 예산 ${format(Math.abs(target - monthly))} ${target >= monthly ? '남음' : '초과'}</b>
        <div>이자 ${format(interest)}${happy ? ' + 월세 ' + format(rent) : ''} + 관리비 ${format(fee)}</div>
        <div>계약금 ${format(contract)} · 입주 시 추가 현금 ${format(contribution - contract)}</div>
        <div>은행 대출 ${format(loan)} · 2년 주거비 ${format(monthly * 24)}</div>
        ${cash < contract ? '<strong>계약금 ' + format(contract - cash) + ' 부족 · 부족분을 마련한 경우의 계산입니다.</strong>' : ''}`;
    };
    this.addEventListener('input', update);
    update();
  }
}
const budgetStyle = document.createElement('style');
budgetStyle.textContent = `
housing-budget{display:block;margin:12px 0;font-size:13px;line-height:1.65}
housing-budget summary{cursor:pointer;font-weight:700;padding:4px 0}
housing-budget .hb-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
housing-budget input{display:block;width:100%;box-sizing:border-box;border:1px solid var(--line,#808a99);background:var(--bg);color:inherit;border-radius:8px;font-size:16px;padding:9px}
housing-budget output,housing-budget small{display:block}
housing-budget small{color:var(--sub);font-size:12px;margin-top:8px}
housing-budget b{font-size:15px}
housing-budget strong{display:block;text-decoration:underline}
`;
document.head.append(budgetStyle);
customElements.define('housing-budget', HousingBudget);
