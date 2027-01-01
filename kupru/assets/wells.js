// Synthetic curves only. Each window is 120 metres deep, sampled at 1 m.
const wells = (() => {
  const centres = [1900, 2200, 1700];
  return centres.map((centre, index) => {
    let seed = 893 + index * 69;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
    const samples = Array.from({length:121}, (_, i) => {
      const t = i + index * 12;
      const bed = (Math.tanh((t - 49) / 3) - Math.tanh((t - 80) / 2.5)) / 2;
      const tilt = 10 * Math.cos(t / 6) + 7 * Math.sin(t / 2.1);
      const gr = Math.round(102 - 62 * bed + tilt + noise() * 25);
      const rt = +(2.2 * Math.pow(9, bed) * (1 + 0.33 * Math.sin(t / 4) + 0.2 * Math.sin(t / 1.6) + noise() * .44)).toFixed(1);
      const phi = Math.round(10 + 13 * bed - tilt / 6 + noise() * 5);
      return {depth:centre + i - 60, gr, rt, phi};
    });
    return {name:'K–0' + (index + 1), samples};
  });
})();
