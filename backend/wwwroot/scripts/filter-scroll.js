(() => {
  document.querySelectorAll('.wa-filter-chips, .hist-filters').forEach((bar) => {
    bar.addEventListener('wheel', (event) => {
      if (bar.scrollWidth <= bar.clientWidth) return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        bar.scrollLeft += event.deltaY;
        event.preventDefault();
      }
    }, { passive: false });

    let dragging = false;
    let dragged = false;
    let startX = 0;
    let startScroll = 0;

    bar.addEventListener('mousedown', (event) => {
      if (event.button !== 0 || event.target.closest('select, option, input')) return;
      if (bar.scrollWidth <= bar.clientWidth) return;
      dragging = true;
      dragged = false;
      startX = event.pageX;
      startScroll = bar.scrollLeft;
      bar.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (event) => {
      if (!dragging) return;
      const deltaX = event.pageX - startX;
      if (Math.abs(deltaX) > 4) {
        dragged = true;
        bar.scrollLeft = startScroll - deltaX;
        event.preventDefault();
      }
    });

    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      bar.style.cursor = '';
    });

    bar.addEventListener('click', (event) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      dragged = false;
    }, true);
  });
})();
