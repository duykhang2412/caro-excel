// Hiệu ứng âm thanh nhẹ bằng Web Audio API (không cần file MP3)
(function () {
  var ctx = null, on = true;
  try { on = localStorage.getItem("ss:sfx") !== "0"; } catch (e) {}
  function ac() { if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); } return ctx; }
  function tone(freq, dur, type, vol) {
    if (!on) return;
    var a = ac(); if (!a) return;
    try {
      var o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.06, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
      o.connect(g); g.connect(a.destination);
      o.start(); o.stop(a.currentTime + dur);
    } catch (e) {}
  }
  window.SFX = {
    move: function () { tone(520, 0.06, "triangle", 0.05); },
    win: function () { tone(523, 0.12); setTimeout(function () { tone(659, 0.12); }, 90); setTimeout(function () { tone(784, 0.22); }, 180); },
    lose: function () { tone(300, 0.16, "sawtooth", 0.04); setTimeout(function () { tone(220, 0.24, "sawtooth", 0.04); }, 140); },
    notify: function () { tone(880, 0.08, "sine", 0.04); },
    toggle: function () { on = !on; try { localStorage.setItem("ss:sfx", on ? "1" : "0"); } catch (e) {} return on; },
    isOn: function () { return on; }
  };
})();
