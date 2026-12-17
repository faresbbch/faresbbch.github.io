// Adds a shadow under the header as soon as the page is scrolled.
const header = document.querySelector('.top');
const lift = () => header.classList.toggle('scrolled', scrollY > 12);
addEventListener('scroll', lift, { passive: true });
lift();
