
(function(){
  'use strict';

  /* â”€â”€ mobile menu toggle â”€â”€ */
  var burger = document.getElementById('burgerBtn');
  var mob    = document.getElementById('mobNav');
  function setMenu(open){
    mob.classList.toggle('show', open);
    document.body.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  burger.addEventListener('click', function(){ setMenu(!mob.classList.contains('show')); });
  mob.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  document.addEventListener('click', function(e){
    if(mob.classList.contains('show') && !mob.contains(e.target) && !burger.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') setMenu(false); });

  /* â”€â”€ scroll-reveal â”€â”€ */
  if('IntersectionObserver' in window){
    var els = document.querySelectorAll('.cc,.pcard,.tc,.lbi,.pillar');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          en.target.style.opacity='1';
          en.target.style.transform='translateY(0)';
          io.unobserve(en.target);
        }
      });
    },{threshold:0.08});
    els.forEach(function(el,i){
      el.style.opacity='0';
      el.style.transform='translateY(18px)';
      var d=(i%6)*0.065+'s';
      el.style.transition='opacity 0.45s ease '+d+', transform 0.45s ease '+d;
      io.observe(el);
    });
  }


  /* ── SHARED CART STATE ── */
  window.VARCHAS_CART = {
    items: [],
    total_price: 0,
    item_count: 0,
    threshold: 99900, // 999 INR in cents
    
    fetchCart: function() {
      var self = this;
      fetch(window.Shopify.routes.root + 'cart.js')
        .then(function(response) { return response.json(); })
        .then(function(cart) {
          self.items = cart.items;
          self.total_price = cart.total_price;
          self.item_count = cart.item_count;
          self.render();
        })
        .catch(function(error) { console.error('Error fetching cart:', error); });
    },
    
    add: function(id, qty) {
      var self = this;
      var formData = { 'items': [{ 'id': id, 'quantity': qty || 1 }] };
      fetch(window.Shopify.routes.root + 'cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      .then(function(response) { return response.json(); })
      .then(function() {
        self.fetchCart();
        self.open();
      })
      .catch(function(error) { console.error('Error adding to cart:', error); });
    },
    
    changeQty: function(key, qty) {
      var self = this;
      var formData = { 'id': key, 'quantity': qty };
      fetch(window.Shopify.routes.root + 'cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      .then(function(response) { return response.json(); })
      .then(function(cart) {
        self.items = cart.items;
        self.total_price = cart.total_price;
        self.item_count = cart.item_count;
        self.render();
      })
      .catch(function(error) { console.error('Error changing cart qty:', error); });
    },
    
    remove: function(key) {
      this.changeQty(key, 0);
    },
    
    open: function() {
      var ov=document.getElementById('cartOverlay'), sb=document.getElementById('cartSidebar');
      if(ov) ov.classList.add('active');
      if(sb) sb.classList.add('active');
      document.body.style.overflow='hidden';
    },
    
    closeSidebar: function() {
      var ov=document.getElementById('cartOverlay'), sb=document.getElementById('cartSidebar');
      if(ov) ov.classList.remove('active');
      if(sb) sb.classList.remove('active');
      document.body.style.overflow='';
    },
    
    render: function() {
      var count = this.item_count;
      var total = this.total_price;
      var left = Math.max(0, this.threshold - total);
      var pct = Math.min(100, (total / this.threshold) * 100);
      
      document.querySelectorAll('.cart-count,[id="cartCount"]').forEach(function(el){ el.textContent=count; });
      var ct=document.getElementById('cartTotal'); if(ct) ct.textContent='₹ ' + (total/100).toLocaleString('en-IN');
      var cl=document.getElementById('cartItemLabel'); if(cl) cl.textContent=count+(count===1?' Item':' Items');
      var sl=document.getElementById('shippingLeft'); if(sl) sl.textContent=left>0?'Add ₹'+(left/100).toLocaleString('en-IN')+' for FREE shipping 🚀':'FREE shipping unlocked 🎉';
      var sf=document.getElementById('shippingFill'); if(sf) sf.style.width=pct+'%';
      
      var container=document.getElementById('cartItems');
      var emptyEl=document.getElementById('cartEmpty');
      var upsellEl=document.getElementById('cartUpsell');
      var footEl=document.getElementById('cartFoot');
      
      if(!container) return;
      if(this.items.length===0){
        container.innerHTML='';
        if(emptyEl)  emptyEl.style.display='flex';
        if(upsellEl) upsellEl.style.display='none';
        if(footEl)   footEl.style.display='none';
      } else {
        if(emptyEl)  emptyEl.style.display='none';
        if(upsellEl) upsellEl.style.display='none'; // Temporarily disabled
        if(footEl)   footEl.style.display='block';
        
        container.innerHTML=this.items.map(function(item){
          var img = item.image ? '<img src="'+item.image+'" alt="'+item.product_title+'" style="width:100%;height:100%;object-fit:cover;">' : '<div style="background:#222;width:100%;height:100%;"></div>';
          var variantTitle = item.variant_title && item.variant_title !== 'Default Title' ? item.variant_title : '';
          return '<div class="cart-item"><div class="ci-img">'+img+'</div><div class="ci-info"><div class="ci-name">'+item.product_title+'</div><div class="ci-variant">'+variantTitle+'</div><div class="ci-row"><div class="ci-qty"><button onclick="VARCHAS_CART.changeQty(\''+item.key+'\','+(item.quantity-1)+')">−</button><span>'+item.quantity+'</span><button onclick="VARCHAS_CART.changeQty(\''+item.key+'\','+(item.quantity+1)+')">+</button></div><div class="ci-price">₹ '+(item.original_line_price/100).toLocaleString('en-IN')+'</div></div></div><button class="ci-remove" onclick="VARCHAS_CART.remove(\''+item.key+'\')">✕</button></div>';
        }).join('');
      }
    }
  };
  
  // Ensure Shopify routes object exists
  window.Shopify = window.Shopify || {};
  window.Shopify.routes = window.Shopify.routes || {};
  window.Shopify.routes.root = window.Shopify.routes.root || '/';

  function closeCart(){ VARCHAS_CART.closeSidebar(); }

  /* ── wire cart open ── */
  var cartBtn = document.getElementById('cartBtn');
  if(cartBtn) cartBtn.onclick = function(){ VARCHAS_CART.open(); };
  var mobCartBtn = document.querySelector('.mob-cart');
  if(mobCartBtn) mobCartBtn.addEventListener('click',function(e){ e.preventDefault(); VARCHAS_CART.open(); setMenu(false); });
  var cartOverlay = document.getElementById('cartOverlay');
  if(cartOverlay) cartOverlay.onclick = function(){ VARCHAS_CART.closeSidebar(); };
  var cartClose = document.getElementById('cartClose');
  if(cartClose) cartClose.onclick = function(){ VARCHAS_CART.closeSidebar(); };

  document.addEventListener('keydown',function(e){ if(e.key==='Escape') VARCHAS_CART.closeSidebar(); });

  /* ── product card add to cart ── */
  document.querySelectorAll('.add-to-cart-form').forEach(function(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      e.stopPropagation();
      var idInput = form.querySelector('input[name="id"]');
      if (idInput && idInput.value) {
        VARCHAS_CART.add(idInput.value, 1);
      }
    });
  });
  
  /* ── main product form add to cart ── */
  var pdpForm = document.getElementById('pdpForm');
  if(pdpForm) {
    pdpForm.addEventListener('submit', function(e){
      e.preventDefault();
      var idInput = pdpForm.querySelector('input[name="id"]');
      var qtyInput = pdpForm.querySelector('input[name="quantity"]');
      var qty = qtyInput ? parseInt(qtyInput.value) : 1;
      if (idInput && idInput.value) {
        VARCHAS_CART.add(idInput.value, qty);
      }
    });
  }

  VARCHAS_CART.fetchCart();

  /* ── newsletter feedback ── */
  var nlf = document.getElementById('nlForm');
  if(nlf){
    nlf.addEventListener('submit', function(){
      var inp=nlf.querySelector('input');
      var btn=nlf.querySelector('button');
      if(!inp || !btn || !inp.value) return;
      btn.textContent='✓ Joined!';
      btn.style.background='#6DBF8A';
      inp.value='';
      setTimeout(function(){ btn.textContent='Arise →'; btn.style.background=''; }, 2400);
    });
  }

})();
