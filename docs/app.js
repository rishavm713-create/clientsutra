// Same idea as unproven() in sutra.py: every number in the draft must appear in facts.md or the posting.
const known = '5years1m+sampleviewsonclientcontent12clientsservedin2025pay36000usd36000';
const NUM = /\d[\d,.]*\s?(?:%|\+|[KMk]\b|lakh|crore|years?|yrs)?/gi;
const norm = s => s.toLowerCase().replace(/[\s,]/g, '').replace(/\.+$/, '');
const draft = document.getElementById('draft'), verdict = document.getElementById('verdict');
const say = (text, cls) => { verdict.className = 'verdict'; void verdict.offsetWidth; verdict.textContent = text; verdict.classList.add(cls); };
document.getElementById('approve').addEventListener('click', () => {
  const bad = (draft.value.match(NUM) || []).map(m => m.trim()).filter(m => !known.includes(norm(m)));
  bad.length ? say(`#2 has numbers not in facts.md or the posting: ${bad.join(', ')}`, 'no') : say('#2 -> approved (nothing sent)', 'yes');
});
document.getElementById('claim').addEventListener('click', () => {
  if (!draft.value.includes('40%')) draft.value += '\n\nWe grew 40% last year.';
  draft.scrollTop = draft.scrollHeight; say('Added. Now press approve.', 'no');
});
draft.addEventListener('input', () => { verdict.textContent = ''; verdict.className = 'verdict'; });
