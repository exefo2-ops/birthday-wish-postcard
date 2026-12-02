const card = document.querySelector('.postcard');
const button = document.querySelector('.wish');
const note = document.querySelector('.wish-note');
const confetti = document.querySelector('#confetti');
const colors = ['#d86467', '#ffcf58', '#91bdd1', '#efaac2', '#93b998'];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function celebrate() {
  if (reducedMotion.matches) return;
  const pieces = document.createDocumentFragment();
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('i');
    piece.style.setProperty('--x', Math.random() * 100 + '%');
    piece.style.setProperty('--drift', (Math.random() - .5) * 160 + 'px');
    piece.style.setProperty('--spin', Math.random() * 540 + 'deg');
    piece.style.setProperty('--duration', 1.5 + Math.random() * 1.3 + 's');
    piece.style.setProperty('--delay', Math.random() * .35 + 's');
    piece.style.setProperty('--color', colors[i % colors.length]);
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
    pieces.append(piece);
  }
  confetti.replaceChildren(pieces);
}

button.hidden = false;
button.addEventListener('click', () => {
  const madeWish = card.classList.toggle('wished');
  button.textContent = madeWish ? 'Relight the candles' : 'Blow out the candles';
  note.textContent = madeWish ? 'My wish is that we get to sit at the same table again soon. Maligayang kaarawan, Tita!' : '';
  if (madeWish) celebrate();
  else confetti.replaceChildren();
});
