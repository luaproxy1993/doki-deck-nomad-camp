// Monochrome hard-edge SVG icons (zero emoji, 0px aesthetic)
export const ICONS = {
  music: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M6 2.5V10.6A2.2 2.2 0 1 0 7.5 12.7V6.2L13 5V9.6A2.2 2.2 0 1 0 14.5 11.7V2.5L6 4.2V2.5Z"/></svg>',
  map: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M1.8 3.2L5.8 2L10.2 3.5L14.2 2.2V12.8L10.2 14L5.8 12.5L1.8 13.8V3.2Z"/><path d="M5.8 2V12.5M10.2 3.5V14"/></svg>',
  fire: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M8.5 1.5C9.2 4 11.8 5.4 11.8 8.6C11.8 11.6 9.8 14 7.8 14C5.5 14 4 12.2 4 9.7C4 7.5 5.4 5.9 6.3 5C6.2 6.4 7 7.1 7.4 7.4C7.2 5.4 7.7 3.2 8.5 1.5Z"/></svg>',
  cam: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M2 4H10.5V12H2V4ZM11.5 6.2L14.5 4.2V11.8L11.5 9.8V6.2Z"/></svg>',
  rv: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M1.5 5H11.5L14.5 8V11.5H12.8A1.8 1.8 0 0 1 9.2 11.5H6.3A1.8 1.8 0 0 1 2.7 11.5H1.5V5ZM3.2 6.8V9H6.2V6.8H3.2ZM7.6 6.8V9H10.8V6.8H7.6Z"/></svg>',
  table: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M1.5 4.5L8 2L14.5 4.5V6H1.5V4.5ZM2.5 8.5H13.5V10H12V14H10.5V10H5.5V14H4V10H2.5V8.5Z"/></svg>',
  follow: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M2 2H6V3.5H3.5V6H2V2ZM10 2H14V6H12.5V3.5H10V2ZM2 10H3.5V12.5H6V14H2V10ZM12.5 10H14V14H10V12.5H12.5V10ZM6.5 6.5H9.5V9.5H6.5V6.5Z"/></svg>',
  panorama: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M1.5 3.5H14.5V12.5H1.5V3.5ZM3 5V11H13V5H3ZM5 9.5L7.2 7L9 8.8L10.4 7.4L12 9.5H5Z"/></svg>',
  tipi: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M6.8 1.8 L13.5 14 H2.5 L9.2 1.8"/><path d="M6.2 14 L8 9.2 L9.8 14"/></svg>',
  safari: '<svg class="ui-ico" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M2 7.5 L8 2.5 L14 7.5"/><path d="M3.2 7 V13.5 H12.8 V7"/><path d="M6.2 13.5 V9.5 H9.8 V13.5"/></svg>',
  chat: '<svg class="ui-ico" viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><path d="M2 2.5H14V11H6.2L3 13.8V11H2V2.5Z"/></svg>',
};

export function mountIcons(root = document) {
  root.querySelectorAll('[data-ico], [data-icon]').forEach((el) => {
    const key = el.getAttribute('data-ico') || el.getAttribute('data-icon');
    if (key && ICONS[key]) el.innerHTML = ICONS[key];
  });
}
