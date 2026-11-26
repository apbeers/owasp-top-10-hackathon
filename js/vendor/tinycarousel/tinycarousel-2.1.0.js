/*!
 * TinyCarousel v2.1.0
 * A tiny, dependency-free image/content carousel.
 * (c) 2024 TinyCarousel contributors - MIT License
 *
 * Release notes: see CHANGELOG.md in this folder.
 *
 * NOTE: TinyCarousel is a FAKE library made up for this hackathon.
 */
(function (global) {
  'use strict';

  var VERSION = '2.1.0';
  var instances = [];

  function TinyCarousel(el, options) {
    if (!(this instanceof TinyCarousel)) return new TinyCarousel(el, options);
    this.el = typeof el === 'string' ? document.querySelector(el) : el;
    this.options = Object.assign({ interval: 3500, autoplay: true }, options || {});
    this.index = 0;
    this.slides = Array.prototype.slice.call(this.el.children);
    this._render();
    if (this.options.autoplay) this.play();
    instances.push(this);
  }

  TinyCarousel.prototype._render = function () {
    var self = this;
    this.slides.forEach(function (s, i) {
      s.style.display = i === self.index ? '' : 'none';
    });
  };
  TinyCarousel.prototype.next = function () {
    this.index = (this.index + 1) % this.slides.length;
    this._render();
  };
  TinyCarousel.prototype.play = function () {
    var self = this;
    clearInterval(this._t);
    this._t = setInterval(function () { self.next(); }, this.options.interval);
  };
  TinyCarousel.prototype.stop = function () { clearInterval(this._t); };

  TinyCarousel.version = VERSION;

  // ---- developer helpers ---------------------------------------------
  // Dumps every carousel's full options object for debugging.
  TinyCarousel.debugDump = function () {
    return instances.map(function (c) { return c.options; });
  };
  // --------------------------------------------------------------------

  global.TinyCarousel = TinyCarousel;
})(window);
