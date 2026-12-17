const io=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
/* cookieless page views and click events */
(function(){var s=document.createElement('script');s.defer=true;s.src='https://cloud.umami.is/script.js';s.setAttribute('data-website-id','7771dbf8-f52b-41ea-9dd2-2d35b6680b9d');s.setAttribute('data-domains','capwv.github.io');document.head.appendChild(s);
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a'):null;if(!a)return;var h=a.getAttribute('href')||'';var n=h.indexOf('wa.me/')>-1?'whatsapp':h.indexOf('drive.google.com')>-1?'sample-download':h.indexOf('paypal.me')>-1?'paypal':h.indexOf('ipn.eg')>-1?'instapay':'';if(!n)return;if(window.umami&&typeof window.umami.track==='function')window.umami.track(n)},true)})();
