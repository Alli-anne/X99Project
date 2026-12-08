const tutorial = document.querySelector('.tutorial');
const slides = [...tutorial.querySelectorAll('.tutorial__slide')];
const dots = [...tutorial.querySelectorAll('.tutorial__dots button')];
const back = tutorial.querySelector('.tutorial__back');
const next = tutorial.querySelector('.tutorial__next');
let current = 0;

function showSlide(index) {
  current = Math.max(0, Math.min(index, slides.length - 1));
  slides.forEach((slide, i) => { slide.hidden = i !== current; });
  dots.forEach((dot, i) => {
    if (i === current) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });
  back.disabled = current === 0;
  next.textContent = current === slides.length - 1 ? 'Restart ↺' : 'Next →';
  tutorial.querySelector('.tutorial__count').textContent = `Step ${current + 1} of ${slides.length}`;
}

back.addEventListener('click', () => showSlide(current - 1));
next.addEventListener('click', () => showSlide((current + 1) % slides.length));
dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));
tutorial.querySelector('.tutorial__controls').hidden = false;

// Keyboard navigation stays inside the tutorial and never advances automatically.
tutorial.addEventListener('keydown', event => {
  if (!tutorial.open) return;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1
    : current + (event.key === 'ArrowRight' ? 1 : -1);
  showSlide(index);
  dots[current].focus();
});

// Swipes on the illustration change steps while vertical gestures still scroll.
let touchStart;
tutorial.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.target.closest('.tutorial__visual')) return;
  touchStart = { x: event.clientX, y: event.clientY };
});
tutorial.addEventListener('pointerup', event => {
  if (!touchStart) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) showSlide(current + (dx < 0 ? 1 : -1));
});
tutorial.addEventListener('pointercancel', () => { touchStart = null; });

const tourLabel = tutorial.querySelector('.tutorial__toggle-label');
tutorial.addEventListener('toggle', () => {
  tourLabel.textContent = tutorial.open ? 'Hide tour' : 'Show tour';
});
