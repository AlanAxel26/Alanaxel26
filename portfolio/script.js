// SCRIPT PRINCIPAL DU PORTFOLIO
// Ordre des animations : 0) écran de chargement, 1) entrée du nom, 2) compétences, 3) le trajet.
// Sans GSAP ou avec « mouvement réduit », rien ne s'anime et tout reste lisible.
(() => {
  // Tout le code est enfermé dans une fonction qui s'exécute seule : les variables restent privées.
  'use strict';

  // root = la balise <html>. On lui ajoute des classes (no-motion, is-loading) que le CSS utilise.
  const root = document.documentElement;

  // Met l'année en cours dans le pied de page.
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ------------------------------------------------------------
     Bouton « retour en haut ». Placé AVANT le test de GSAP ci-dessous : il marche aussi sans GSAP et avec « mouvement réduit ».
     Il apparaît quand on a descendu d'environ un écran (et son chevron devient double après 2 écrans), et ramène tout en haut (en douceur, sauf si la personne a demandé
     moins d'animations dans son système).
     ------------------------------------------------------------ */
  function initToTop() {
    const btn = document.querySelector('.to-top');
    if (!btn) return;

    // On ne recalcule qu'une fois par image affichée (requestAnimationFrame) : le défilement ne ralentit pas.
    let waiting = false;
    const update = () => {
      waiting = false;
      const y = window.scrollY;
      btn.classList.toggle('is-visible', y > window.innerHeight * 0.8);
      // Au-delà de 2 écrans de hauteur, le chevron devient double : on est loin du haut de la page.
      btn.classList.toggle('is-double', y > window.innerHeight * 2);
    };
    const onScroll = () => {
      if (!waiting) {
        waiting = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    btn.addEventListener('click', (e) => {
      e.preventDefault(); // on remplace le saut brutal du lien par une remontée douce
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    });
  }
  initToTop();

  /* ------------------------------------------------------------
     Menu hamburger (téléphone). Placé AVANT le test de GSAP : il marche aussi sans GSAP et avec « mouvement réduit »
     (les transitions sont dans le CSS). Ouvrir : le panneau couvre l'écran, la page derrière est bloquée (inert, pas de défilement)
     et le focus passe au premier lien. Fermer : bouton, touche Échap, clic sur un lien, ou passage en écran large.
     ------------------------------------------------------------ */
  function initMenu() {
    const btn = document.querySelector('.nav__toggle');
    const panel = document.getElementById('menu');
    if (!btn || !panel) return;
    const root = document.documentElement;
    // Ce qui doit être bloqué derrière le panneau : le contenu, le pied de page, le bouton « retour en haut », le lien d'évitement.
    const behind = document.querySelectorAll('main, footer, .to-top, .skip');
    const wide = window.matchMedia('(min-width: 40rem)');

    const setOpen = (open, returnFocus) => {
      if (open === root.classList.contains('menu-open')) return;
      root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      behind.forEach((el) => { el.inert = open; });
      if (open) {
        panel.hidden = false;
        // Un tour de boucle plus tard, pour que la transition CSS parte de l'état « fermé ».
        requestAnimationFrame(() => {
          panel.classList.add('is-open');
          const first = panel.querySelector('a');
          if (first) first.focus({ preventScroll: true });
        });
      } else {
        panel.classList.remove('is-open');
        // On cache le panneau (display) une fois la transition finie, pour qu'il ne soit plus atteignable au clavier.
        window.setTimeout(() => { if (!root.classList.contains('menu-open')) panel.hidden = true; }, 450);
        if (returnFocus) btn.focus({ preventScroll: true });
      }
    };

    btn.addEventListener('click', () => setOpen(!root.classList.contains('menu-open'), true));
    // Un clic sur un lien ferme le menu ; le lien fait ensuite défiler la page jusqu'à sa section.
    panel.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false, false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) setOpen(false, true);
    });
    // Si on tourne le téléphone ou qu'on agrandit la fenêtre, le menu du haut revient : on ferme le panneau.
    const onWide = () => { if (wide.matches) setOpen(false, false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else wide.addListener(onWide);
  }
  initMenu();

  // Sans GSAP (réseau bloqué) ou avec "mouvement réduit" : tout reste visible, sans animation.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger || reduceMotion) {
    root.classList.add('no-motion');
    return;
  }

  // Active le plugin ScrollTrigger (animations liées au défilement).
  gsap.registerPlugin(ScrollTrigger);

  // Lit une variable CSS, par exemple css('--accent'), pour réutiliser les couleurs du site.
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();

  /* ------------------------------------------------------------
     1. Entrée de la page : le nom est tapé lettre par lettre (curseur clignotant),
        puis le reste apparaît.
     ------------------------------------------------------------ */
  function heroIntro() {
    // Découpe le texte de chaque ligne en lettres (<span class="ch">) pour pouvoir les animer une par une.
    document.querySelectorAll('[data-split]').forEach((line) => {
      const text = line.textContent;
      line.textContent = '';
      [...text].forEach((char) => {
        const span = document.createElement('span');
        span.className = 'ch';
        span.textContent = char;
        line.appendChild(span);
      });
    });

    // Rend les lignes visibles (le CSS les cache au départ). Les lettres, elles, sont cachées : elles seront « tapées » une à une.
    gsap.set('.hero__line, .hero__role', { autoAlpha: 1 });
    gsap.set('[data-split] .ch', { autoAlpha: 0 });

    // Le reste (menu, phrase, boutons) apparaît en fondu pendant que le nom se tape.
    gsap.fromTo(
      '[data-intro]',
      { autoAlpha: 0, y: 16 },
      { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12, ease: 'power4.out', delay: 0.5 }
    );
    nameTyping();
  }

  // Le nom « Alan Axel » puis « Développeur web » sont tapés une lettre après l'autre, avec un curseur qui clignote. Il reste affiché quelques secondes,
  // s'efface lettre par lettre, puis recommence, sans fin. Les lettres cachées gardent leur place : le texte ne bouge jamais.
  // Cette boucle suit le temps, pas le défilement : elle continue aussi quand degrade() simplifie la page (aperçu dans un cadre, par exemple).
  let heroLoop = null;
  function nameTyping() {
    const letters = gsap.utils.toArray('[data-split] .ch');
    if (!letters.length) return;
    // Le curseur : un petit trait orange (dessiné par le CSS, .caret) qu'on déplace juste après la dernière lettre visible.
    const caret = document.createElement('span');
    caret.className = 'caret';
    caret.setAttribute('aria-hidden', 'true');
    const place = (k) => { if (k < 0) letters[0].before(caret); else letters[k].after(caret); };
    const show = (k) => { gsap.set(letters[k], { autoAlpha: 1 }); place(k); };
    const hide = (k) => { gsap.set(letters[k], { autoAlpha: 0 }); place(k - 1); };
    const typing = (on) => caret.classList.toggle('is-typing', on); // pendant la frappe le curseur reste allumé

    const last = letters.length - 1;
    heroLoop = gsap.timeline({ repeat: -1 });
    heroLoop.add(() => { gsap.set(letters, { autoAlpha: 0 }); place(-1); typing(false); });
    heroLoop.add(() => {}, '+=0.9'); // le curseur clignote seul avant de commencer
    letters.forEach((_, k) => {
      // Une courte pause à chaque changement de ligne : après « Alan », puis avant « Développeur web ».
      const wait = k === 0 ? 0 : (letters[k - 1].parentNode !== letters[k].parentNode ? 0.3 : 0.13);
      heroLoop.add(() => { typing(true); show(k); }, `+=${wait}`);
    });
    heroLoop.add(() => typing(false), '+=0.05');
    heroLoop.add(() => {}, '+=3'); // le nom reste affiché, le curseur clignote
    for (let k = last; k >= 0; k--) heroLoop.add(() => { typing(true); hide(k); }, '+=0.06');
    heroLoop.add(() => typing(false), '+=0.05');
    heroLoop.add(() => {}, '+=0.4');

    // On met la boucle en pause quand le hero n'est plus à l'écran (rien à animer pour rien).
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) heroLoop.resume(); else heroLoop.pause();
      });
      io.observe(document.querySelector('.hero'));
    }
  }

  /* ------------------------------------------------------------
     0. Écran de chargement : le compteur monte pendant que la page
        et les polices se chargent, puis le panneau glisse vers le haut
        et l'entrée du hero démarre juste derrière.
     ------------------------------------------------------------ */
  function runLoader(onExit) {
    // Si l'écran de chargement n'existe pas, on lance directement la suite.
    const panel = document.querySelector('.loader');
    if (!panel) { onExit(); return; }

    // Les deux éléments à mettre à jour : le nombre et la barre. state.v = pourcentage actuel (0 à 100).
    const num = panel.querySelector('.loader__num');
    const fill = panel.querySelector('.loader__fill');
    const state = { v: 0 };
    // Affiche le pourcentage actuel dans le texte et dans la barre.
    const render = () => {
      num.textContent = Math.round(state.v);
      fill.style.transform = 'scaleX(' + state.v / 100 + ')';
    };

    // Bloque le défilement pendant le chargement (voir le CSS).
    root.classList.add('is-loading');

    // Une promesse = « quelque chose qui sera prêt plus tard ». Ici : la page ET les polices sont chargées.
    const pageReady = new Promise((resolve) => {
      const done = () => resolve();
      if (document.readyState === 'complete') done();
      else window.addEventListener('load', done, { once: true });
    }).then(() => (document.fonts && document.fonts.ready) || null);

    // On n'attend jamais plus de 4,5 s, même si une police tarde.
    const waitAtMost = Promise.race([
      pageReady,
      new Promise((resolve) => setTimeout(resolve, 4500)),
    ]);

    // Le compteur monte d'abord jusqu'à 85 % en 1,4 seconde.
    const climb = new Promise((resolve) => {
      gsap.to(state, { v: 85, duration: 1.4, ease: 'power2.out', onUpdate: render, onComplete: resolve });
    });

    // Quand la page est prête ET que le compteur a atteint 85 %, on termine jusqu'à 100 % puis on sort.
    Promise.all([waitAtMost, climb]).then(() => {
      gsap.to(state, {
        v: 100,
        duration: 0.5,
        ease: 'power1.inOut',
        onUpdate: render,
        onComplete: exit,
      });
    });

    // Sortie : le texte monte et disparaît, le panneau glisse vers le haut, puis l'animation du hero démarre (onExit).
    function exit() {
      root.classList.remove('is-loading');
      gsap.timeline()
        .to('.loader__top, .loader__count', { yPercent: -25, autoAlpha: 0, duration: 0.45, ease: 'power2.in' })
        .to(panel, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, '-=0.1')
        .add(onExit, '-=0.5')
        .add(() => {
          panel.style.display = 'none';
          ScrollTrigger.refresh();
        });
    }
  }

  /* ------------------------------------------------------------
     2. Compétences : le « 08 » compte jusqu'à huit et les 4 cases
        montent l'une après l'autre.
     ------------------------------------------------------------ */
  function skillsReveal() {
    // Le grand « 08 » compte de 00 à 08 quand il entre à l'écran. Le texte final reste « 08 » dans le HTML (lisible sans JS).
    const num = document.querySelector('.skills__num');
    if (num) {
      const s = { v: 0 };
      num.textContent = '00';
      gsap.to(s, {
        v: 8,
        duration: 1.4,
        ease: 'power2.out',
        onUpdate: () => { num.textContent = String(Math.round(s.v)).padStart(2, '0'); },
        onComplete: () => { num.textContent = '08'; },
        scrollTrigger: { trigger: '.skills__big', start: 'top 85%', once: true },
      });
    }
    // Les 4 cases (Interface, Serveur...) montent l'une après l'autre.
    gsap.from('.skills__cell', {
      autoAlpha: 0,
      y: 24,
      duration: 0.7,
      stagger: 0.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.skills__cells', start: 'top 88%', once: true },
    });
  }

  /* ------------------------------------------------------------
     3. Le trajet : à l'arrivée de chaque étape, son point
        apparaît avec une onde, le texte monte, puis le trait
        vers l'étape suivante se trace (navigateur > serveur > base).
     ------------------------------------------------------------ */
  function trailReveal() {
    const nodes = gsap.utils.toArray('.trail__node');
    if (!nodes.length) return;
    // Sur grand écran les 3 étapes arrivent ensemble : on les décale pour qu'elles se suivent. Sur téléphone, chacune part quand on y arrive.
    const side = window.matchMedia('(min-width: 52rem)').matches;
    nodes.forEach((node, i) => {
      const dot = node.querySelector('.trail__dot');
      const line = node.querySelector('.trail__line');
      const content = node.querySelectorAll('.trail__where, .trail__tools li, .trail__why');
      const tl = gsap.timeline({
        delay: side ? i * 0.55 : 0,
        scrollTrigger: { trigger: node, start: 'top 85%', once: true },
      });
      tl.from(dot, { scale: 0, duration: 0.45, ease: 'back.out(2.2)' })
        .from(content, { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.07, ease: 'power3.out' }, '<0.1')
        .fromTo(line, { '--p': 0 }, { '--p': 1, duration: 0.7, ease: 'power2.inOut' }, '>-0.2');
    });
    // Git, GitHub et l'IA arrivent après le trajet.
    gsap.from('.trail__extra li', {
      autoAlpha: 0,
      y: 20,
      duration: 0.7,
      stagger: 0.12,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.trail__extra', start: 'top 90%', once: true },
    });
  }

  /* ------------------------------------------------------------
     4. Révélations au défilement : les titres, les textes, les
        projets, les boutons de contact et le pied de page
        apparaissent quand on arrive dessus.
        En plus : une barre de progression en haut de la page et un
        effet de profondeur sur le nom du hero.
     ------------------------------------------------------------ */

  // Listes de ce que ces animations créent. degrade() s'en sert pour tout arrêter et tout rendre visible.
  const revealed = [];   // les éléments cachés au départ
  const tweens = [];     // les animations
  const observers = [];  // les « guetteurs » qui attendent qu'un élément entre à l'écran

  // Lance une animation (créée en pause) quand l'élément entre dans l'écran, une seule fois.
  // IntersectionObserver fonctionne même pour un élément tout en bas de la page, contrairement à un départ fixe.
  function playWhenVisible(trigger, tween, margin) {
    if (!('IntersectionObserver' in window)) { tween.progress(1); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { tween.play(); io.disconnect(); }
    }, { rootMargin: margin || '0px 0px -10% 0px' });
    io.observe(trigger);
    observers.push(io);
  }

  // Crée une animation « arrive depuis un état caché » et la déclenche quand `trigger` devient visible.
  // clearProps efface les styles écrits par GSAP à la fin : les effets de survol du CSS reprennent la main.
  function reveal(trigger, targets, vars, margin) {
    const list = gsap.utils.toArray(targets);
    if (!list.length) return;
    revealed.push(...list);
    const tween = gsap.from(list, { ...vars, paused: true, clearProps: 'opacity,visibility,transform' });
    tweens.push(tween);
    playWhenVisible(trigger, tween, margin);
  }

  // Découpe un titre en mots : <span class="word"><span class="word__in">mot</span></span>.
  // Le cadre .word cache ce qui dépasse (voir le CSS) : chaque mot sort du bas du cadre en montant.
  function splitWords(title) {
    const text = title.textContent.trim();
    // Les lecteurs d'écran lisent le titre entier ; les mots découpés leur sont cachés.
    title.setAttribute('aria-label', text);
    title.textContent = '';
    const words = text.split(/\s+/);
    words.forEach((word, i) => {
      const outer = document.createElement('span');
      outer.className = 'word';
      outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'word__in';
      inner.textContent = word;
      outer.appendChild(inner);
      title.appendChild(outer);
      // Une espace entre les mots, pour que le texte passe à la ligne normalement.
      if (i < words.length - 1) title.appendChild(document.createTextNode(' '));
    });
    return title.querySelectorAll('.word__in');
  }

  function sectionReveals() {
    // 1) Titres de section : les mots montent l'un après l'autre.
    gsap.utils.toArray('.title').forEach((title) => {
      reveal(title, splitWords(title), { yPercent: 115, duration: 0.9, stagger: 0.07, ease: 'power4.out' });
    });

    // 2) Textes d'introduction : fondu avec un léger mouvement vers le haut.
    gsap.utils.toArray('.lede, .skills__intro').forEach((el) => {
      reveal(el, el, { autoAlpha: 0, y: 22, duration: 0.8, ease: 'power3.out' });
    });

    // 3) Projets : les lignes arrivent l'une après l'autre.
    const list = document.querySelector('.work__list');
    if (list) {
      reveal(list, list.querySelectorAll('.work__row'), { autoAlpha: 0, y: 32, duration: 0.8, stagger: 0.14, ease: 'power3.out' });
    }

    // 4) Contact : les trois boutons arrivent avec un petit rebond.
    // On anime les <li> et pas les boutons, car les boutons ont déjà une transition CSS pour leur survol.
    const links = document.querySelector('.contact__links');
    if (links) {
      reveal(links, links.querySelectorAll('li'), { autoAlpha: 0, y: 36, scale: 0.92, duration: 0.8, stagger: 0.12, ease: 'back.out(1.6)' }, '0px 0px -5% 0px');
    }

    // 5) Pied de page : simple fondu.
    const footer = document.querySelector('.footer');
    if (footer) reveal(footer, footer, { autoAlpha: 0, y: 16, duration: 0.8, ease: 'power2.out' }, '0px');
  }

  // Barre de progression orange en haut de la page : elle se remplit pendant qu'on descend.
  // scrub: 0.3 = elle suit le défilement avec un tout petit retard, ce qui l'adoucit.
  function scrollProgress() {
    const bar = document.querySelector('.progress span');
    if (!bar) return;
    gsap.fromTo(bar, { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
    });
  }

  // Profondeur : en descendant, le nom du hero monte un peu plus vite que la page et s'estompe.
  // Il sert de première « couche » : le reste du hero reste en place.
  function heroParallax() {
    const name = document.querySelector('.hero__name');
    if (!name) return;
    gsap.to(name, {
      y: () => -window.innerHeight * 0.1,
      autoAlpha: 0.2,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
  }

  /* ------------------------------------------------------------
     Si la page est affichée dans un cadre qui ne défile pas lui-même
     (aperçu), les animations liées au scroll ne peuvent pas marcher :
     on garde l'entrée animée et le reste reste statique et lisible.
     ------------------------------------------------------------ */
  let degraded = false;
  // « Plat » = la page n'est pas plus haute que l'écran (ex. aperçu dans un cadre) : le défilement ne peut pas piloter l'animation.
  const isFlat = () => root.scrollHeight <= window.innerHeight * 1.15;

  // Mode simplifié : on supprime les animations liées au défilement et on affiche tout.
  const degrade = () => {
    if (degraded) return;
    degraded = true;
    ScrollTrigger.getAll().forEach((t) => t.kill(true));
    gsap.set('.skills__cell', { clearProps: 'all' });
    const skNum = document.querySelector('.skills__num');
    if (skNum) skNum.textContent = '08';
    // On arrête les révélations et on remet tout ce qu'elles cachaient en état normal.
    observers.forEach((o) => o.disconnect());
    tweens.forEach((t) => t.kill());
    if (revealed.length) gsap.set(revealed, { clearProps: 'all' });
    gsap.set('.hero__name', { clearProps: 'all' });
    gsap.set('.trail__line', { '--p': 1 });
    gsap.set('.trail__dot, .trail__where, .trail__tools li, .trail__why, .trail__extra li', { clearProps: 'all' });
  };

  // Installe les animations liées au défilement (compétences, trajet, révélations, progression et profondeur).
  const setup = () => {
    if (isFlat()) { degrade(); return; }
    skillsReveal();
    trailReveal();
    sectionReveals();
    scrollProgress();
    heroParallax();
    // Quand la fenêtre change de taille (avec 0,3 s d'attente), on passe en mode simplifié si la page est devenue « plate ».
    let timer;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (isFlat()) degrade(); }, 300);
    });
  };

  // Démarrage : l'écran de chargement d'abord ; quand il a fini, l'animation du hero démarre.
  runLoader(heroIntro);

  // On installe le reste une fois la page chargée (petit délai pour laisser la mise en page se stabiliser).
  if (document.readyState === 'complete') setTimeout(setup, 400);
  else window.addEventListener('load', () => setTimeout(setup, 400));

  // Recalcule les positions une fois les polices chargées.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();
