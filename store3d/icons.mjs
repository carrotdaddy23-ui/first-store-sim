const icons = {
 cube:'<path d="M12 3 21 8v9l-9 5-9-5V8l9-5Z"/><path d="m3 8 9 5 9-5m-9 5v9M7.5 5.5l9 5"/>',
 cloud:'<path d="M7 18H6a4 4 0 0 1-.7-7.9 6 6 0 0 1 11.4-1.7A4.8 4.8 0 0 1 18 18h-1"/><path d="m9 16 2 2 4-4"/>',
 store:'<path d="M3 10 5 4h14l2 6M4 13v7h16v-7M9 20v-5h6v5M3 10v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0v-1Z"/><path d="m10 4-1 6m5-6 1 6"/>',
 layout:'<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 10h17M10 10v10"/>',
 chair:'<path d="M6 13V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v7M5 13h14v4H5zM6 17v4m12-4v4"/>',
 plant:'<path d="M8 15h8l-1.25 6h-5.5L8 15Zm4 0V7M12 11c-4 0-6-2.4-6-6 4 0 6 2.4 6 6Zm0-2c4 0 6-2.4 6-6-4 0-6 2.4-6 6Z"/>',
 sign:'<rect x="4" y="9" width="16" height="10" rx="2"/><path d="m7 9 5-5 5 5m-8 5h6"/>',
 bulb:'<path d="M9 18h6m-5 3h4m-5-6c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
 moon:'<path d="M20.4 15.1A8.8 8.8 0 0 1 8.9 3.6 8.9 8.9 0 1 0 20.4 15Z"/>',
 edit:'<path d="m5 15-1 5 5-1L20 8l-4-4L5 15Zm9-9 4 4"/>',
 undo:'<path d="M8 5 3 10l5 5m-5-5h12a5 5 0 0 1 0 10h-4"/>',
 redo:'<path d="m16 5 5 5-5 5m5-5H9a5 5 0 0 0 0 10h4"/>',
 orbit:'<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-40 12 12)"/><path d="M4 6 5.4 5m13 14 1.4-1.2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 minus:'<path d="M5 12h14"/>',
 focus:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="2.5"/>',
 hand:'<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1c-2 0-3-1-4-2l-5-5a1.6 1.6 0 0 1 2.2-2.2L8 14"/>',
 reset:'<path d="M4 12a8 8 0 1 1 2.3 5.7M4 7v5h5"/>',
 mute:'<path d="M4 9h4l5-4v14l-5-4H4zM17 10l4 4m0-4-4 4"/>',
 sound:'<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
 rotate:'<path d="M4 11a8 8 0 1 1 2.5 6.5M4 6v5h5"/>',
 move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 trash:'<path d="M4 7h16m-13 0 1 13h8l1-13m-7 4v5m4-5v5M9 7V4h6v3"/>',
 palette:'<path d="M20.5 12a8.5 8.5 0 1 0-8.5 8.5h1.5a1.6 1.6 0 0 0 1.2-2.7c-.8-.9-.1-2.3 1.1-2.3H18a2.5 2.5 0 0 0 2.5-2.5Z"/><path d="M7.5 12h.01m2-4h.01m5 0h.01m3 3h.01" stroke-width="3"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',
 sparkle:'<path d="M12 2c.9 6.2 3.8 9.1 10 10-6.2.9-9.1 3.8-10 10-.9-6.2-3.8-9.1-10-10 6.2-.9 9.1-3.8 10-10Z"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 share:'<path d="M12 15V3m-5 5 5-5 5 5M5 12v8h14v-8"/>',
 link:'<path d="M10 14a4 4 0 0 0 6 .3l3-3a4 4 0 0 0-6-6l-1 1m2 4a4 4 0 0 0-6-.3l-3 3a4 4 0 0 0 6 6l1-1"/>',
};
export function icon(name){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]??'')+'</svg>';
}
export function setIcons(root=document){
  root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});
}
