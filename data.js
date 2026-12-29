/* All content for the app. No Cambridge PDFs or outside links are kept here.
   Maths markup: ^{..} raised, _{..} lowered, [[a|b]] fraction. Lines split on \n. */

const SPECIMEN_QS = [
  [1, 3, ['differentiation'], 'Gradients of chords and the limit'],
  [2, 4, ['functions'], 'Inverse and composite functions'],
  [3, 4, ['apgp'], 'Arithmetic progression, finding n'],
  [4, 5, ['integration'], 'Finding a curve from its gradient'],
  [5, 5, ['functions'], 'Translating, stretching and reflecting graphs'],
  [6, 5, ['binomial'], 'Binomial expansion coefficients'],
  [7, 6, ['trigonometry'], 'Rearranging and solving an equation'],
  [8, 6, ['differentiation'], 'Connected rates of change'],
  [9, 7, ['circular'], 'Shaded area between two circles'],
  [10, 8, ['coordinate'], 'Circle, chord and midpoint'],
  [11, 9, ['quadratics', 'functions'], 'Range, roots and the discriminant'],
  [12, 13, ['differentiation', 'integration'], 'Turning points, area and least gradient']
];

const OFFICIAL = [
  { id: 's24-11', title: 'May/June 2024', code: '9709/11', kind: 'Past paper', minutes: 110, marks: 75,
    qs: [
      [1, 5, ['quadratics'], 'Completing the square, hidden quadratic'],
      [2, 6, ['functions', 'trigonometry'], 'Transforming a sine curve'],
      [3, 5, ['binomial'], 'Binomial expansion, unknown constant'],
      [4, 3, ['differentiation'], 'Gradients of chords and the limit'],
      [5, 6, ['trigonometry'], 'Proving an identity, then solving'],
      [6, 7, ['functions'], 'Inverse function and its graph'],
      [7, 8, ['circular'], 'Perimeter and area with two arcs'],
      [8, 8, ['apgp'], 'Arithmetic and geometric progressions'],
      [9, 6, ['integration'], 'Volume of revolution'],
      [10, 8, ['coordinate', 'quadratics'], 'Tangents from a point to a circle'],
      [11, 13, ['differentiation', 'coordinate'], 'Decreasing function, tangent and normal']
    ] },
  { id: 'sp27-1', hidden: true, title: '2027 specimen', code: '9709/01', kind: 'Specimen', minutes: 110, marks: 75,
    note: 'Same questions as the 2020 specimen, set out in the new layout with a separate answer booklet.',
    qs: SPECIMEN_QS },
  { id: 'sp20-1', hidden: true, title: '2020 specimen', code: '9709/01', kind: 'Specimen', minutes: 110, marks: 75,
    qs: SPECIMEN_QS }
].filter(p => !p.hidden); // delete 'hidden: true' to bring a paper back

/* Tracker: every P1 paper from 2020 to June 2026. Variant 15 began in 2025. */
const TRACK = [];
for (let y = 2026; y >= 2020; y--) {
  const vs = y >= 2025 ? [11, 12, 13, 15] : [11, 12, 13];
  for (const [s, name, list] of [['w', 'Oct/Nov', y === 2026 ? [] : vs], ['s', 'May/June', vs], ['m', 'Feb/March', [12]]])
    for (const v of list) {
      const id = s + String(y).slice(2) + '-' + v;
      if (!OFFICIAL.some(p => p.id === id)) TRACK.push({ id, year: y, title: name + ' ' + y, code: '9709/' + v, minutes: 110, marks: 75 });
    }
}

const TOPICS = [
  { id: 'quadratics', name: 'Quadratics', sym: 'x²', blurb: 'Completing the square, the discriminant and inequalities',
    facts: ['ax^{2} + bx + c = 0 gives x = [[−b ± √(b^{2} − 4ac)|2a]]', 'b^{2} − 4ac > 0: two real roots. = 0: equal roots. < 0: no real roots.', 'y = (x − p)^{2} + q has its lowest point at (p, q).', 'A line and curve: put them equal, then use the discriminant.'],
    qs: [
      [3, 'Express x^{2} − 8x + 21 in the form (x − a)^{2} + b. State the least value of the expression and the value of x where it occurs.', '(x − 4)^{2} − 16 + 21 = (x − 4)^{2} + 5\nThe least value is 5, when x = 4.'],
      [2, 'Find the values of k for which 2x^{2} + kx + 8 = 0 has equal roots.', 'Equal roots: k^{2} − 4(2)(8) = 0\nk^{2} = 64\nk = 8 or k = −8'],
      [3, 'Solve x^{4} − 13x^{2} + 36 = 0.', 'Let u = x^{2}: u^{2} − 13u + 36 = 0\n(u − 4)(u − 9) = 0, so x^{2} = 4 or 9\nx = ±2 or x = ±3'],
      [4, 'Find the set of values of k for which the line y = kx − 3 does not meet the curve y = x^{2} + 2x + 1.', 'x^{2} + 2x + 1 = kx − 3 gives x^{2} + (2 − k)x + 4 = 0\nNo real roots: (2 − k)^{2} − 16 < 0\n−4 < k − 2 < 4\n−2 < k < 6'],
      [4, 'Solve the simultaneous equations y = 2x − 1 and x^{2} + y^{2} = 13.', 'x^{2} + (2x − 1)^{2} = 13\n5x^{2} − 4x − 12 = 0\n(x − 2)(5x + 6) = 0\nx = 2, y = 3 or x = −[[6|5]], y = −[[17|5]]']
    ] },
  { id: 'functions', name: 'Functions', sym: 'f(x)', blurb: 'Range, inverse, composite functions and transformations',
    facts: ['fg(x) means do g first, then f.', 'Only a one-one function has an inverse.', 'The graph of f^{−1} is the graph of f reflected in y = x.', 'Domain of f^{−1} = range of f, and the other way round.', 'f(x + a) moves left by a. af(x) stretches vertically, factor a. f(ax) stretches horizontally, factor [[1|a]].'],
    qs: [
      [4, 'f(x) = x^{2} − 6x + 4 for x ≥ 3. Find the range of f and an expression for f^{−1}(x), stating its domain.', 'f(x) = (x − 3)^{2} − 5, so the range is f(x) ≥ −5\ny + 5 = (x − 3)^{2}, and x ≥ 3 so take the positive root\nf^{−1}(x) = 3 + √(x + 5), for x ≥ −5'],
      [3, 'f(x) = 2x − 3 and g(x) = x^{2} + 1 for all real x. Solve gf(x) = 26.', '(2x − 3)^{2} + 1 = 26\n2x − 3 = ±5\nx = 4 or x = −1'],
      [3, 'f(x) = [[3x + 1|x − 2]] for x ≠ 2. Find f^{−1}(x).', 'y(x − 2) = 3x + 1\nxy − 3x = 2y + 1, so x = [[2y + 1|y − 3]]\nf^{−1}(x) = [[2x + 1|x − 3]], x ≠ 3'],
      [3, 'The curve y = f(x) has a maximum point at (4, 6). Find the maximum point of y = 2f(x + 1) − 3.', 'f(x + 1) moves the graph 1 left: x = 3\nStretch by factor 2, then move 3 down: 2 × 6 − 3 = 9\nThe maximum point is (3, 9)'],
      [3, 'f(x) = x^{2} + 4x for x ≤ k. Find the greatest value of k for which f has an inverse.', 'f must be one-one, so stop at the turning point\nf(x) = (x + 2)^{2} − 4 turns at x = −2\nk = −2']
    ] },
  { id: 'coordinate', name: 'Coordinate geometry', sym: '(x, y)', blurb: 'Straight lines, circles, tangents and intersections',
    facts: ['Perpendicular lines: m_{1}m_{2} = −1', 'Circle, centre (a, b), radius r: (x − a)^{2} + (y − b)^{2} = r^{2}', 'x^{2} + y^{2} + 2gx + 2fy + c = 0 has centre (−g, −f) and radius √(g^{2} + f^{2} − c).', 'A tangent is perpendicular to the radius at the point of contact.', 'The angle in a semicircle is a right angle.'],
    qs: [
      [4, 'A is (1, 2) and B is (7, 6). Find the equation of the perpendicular bisector of AB.', 'Midpoint: (4, 4)\nGradient of AB = [[4|6]] = [[2|3]], so the perpendicular gradient is −[[3|2]]\ny − 4 = −[[3|2]](x − 4)\n3x + 2y = 20'],
      [3, 'Find the centre and radius of the circle x^{2} + y^{2} − 6x + 4y − 12 = 0.', '(x − 3)^{2} − 9 + (y + 2)^{2} − 4 − 12 = 0\n(x − 3)^{2} + (y + 2)^{2} = 25\nCentre (3, −2), radius 5'],
      [3, 'Find the equation of the tangent to the circle x^{2} + y^{2} = 20 at the point (4, 2).', 'Gradient of the radius = [[2|4]] = [[1|2]], so the tangent has gradient −2\ny − 2 = −2(x − 4)\ny = −2x + 10'],
      [4, 'The points (−1, 3) and (5, 11) are the ends of a diameter of a circle. Find the equation of the circle.', 'Centre = midpoint = (2, 7)\nr^{2} = (5 − 2)^{2} + (11 − 7)^{2} = 25\n(x − 2)^{2} + (y − 7)^{2} = 25'],
      [4, 'The line y = 2x + c is a tangent to the circle x^{2} + y^{2} = 5. Find the possible values of c.', 'x^{2} + (2x + c)^{2} = 5 gives 5x^{2} + 4cx + c^{2} − 5 = 0\nTangent: 16c^{2} − 20(c^{2} − 5) = 0\n4c^{2} = 100\nc = 5 or c = −5']
    ] },
  { id: 'circular', name: 'Circular measure', sym: 'rθ', blurb: 'Radians, arc length, sectors and segments',
    facts: ['π radians = 180°', 'Arc length s = rθ (θ in radians)', 'Sector area A = [[1|2]]r^{2}θ', 'Segment area = [[1|2]]r^{2}(θ − sin θ)', 'Set your calculator to radians.'],
    qs: [
      [3, 'A sector has radius 8 cm and angle 1.2 radians. Find its arc length and its area.', 'Arc = 8 × 1.2 = 9.6 cm\nArea = [[1|2]] × 8^{2} × 1.2 = 38.4 cm^{2}'],
      [3, 'A sector of radius 6 cm has perimeter 21 cm. Find its angle in radians and its area.', '6 + 6 + 6θ = 21, so θ = 1.5\nArea = [[1|2]] × 36 × 1.5 = 27 cm^{2}'],
      [4, 'A chord of a circle of radius 10 cm makes an angle of [[π|3]] at the centre. Find the exact area of the minor segment.', 'Sector = [[1|2]] × 100 × [[π|3]] = [[50π|3]]\nTriangle = [[1|2]] × 100 × sin [[π|3]] = 25√3\nSegment = [[50π|3]] − 25√3 (about 9.06 cm^{2})'],
      [4, 'A sector has angle 1.5 radians and area 48 cm^{2}. Find its perimeter.', '[[1|2]]r^{2} × 1.5 = 48, so r^{2} = 64 and r = 8\nPerimeter = 8 + 8 + 8 × 1.5 = 28 cm'],
      [5, 'A and B lie on a circle with centre O and radius 5 cm, and angle AOB = [[2π|3]]. The tangents at A and B meet at T. Find the area between the two tangents and the minor arc AB, to 3 significant figures.', 'AT = 5 tan [[π|3]] = 5√3\nArea OATB = 2 × [[1|2]] × 5 × 5√3 = 25√3\nSector = [[1|2]] × 25 × [[2π|3]] = [[25π|3]]\nArea = 25√3 − [[25π|3]] = 17.1 cm^{2}']
    ] },
  { id: 'trigonometry', name: 'Trigonometry', sym: 'sin θ', blurb: 'Graphs, identities, exact values and equations',
    facts: ['sin^{2} θ + cos^{2} θ = 1', 'tan θ = [[sin θ|cos θ]]', 'sin 30° = [[1|2]], cos 30° = [[√3|2]], tan 30° = [[1|√3]]', 'sin 45° = cos 45° = [[1|√2]], tan 45° = 1', 'For an equation in 2x, double the range before you solve.'],
    qs: [
      [4, 'Solve 2 sin^{2} x = 3 cos x for 0° ≤ x ≤ 360°.', '2(1 − cos^{2} x) = 3 cos x\n2 cos^{2} x + 3 cos x − 2 = 0\n(2 cos x − 1)(cos x + 2) = 0\ncos x = [[1|2]] (cos x = −2 is impossible)\nx = 60° or x = 300°'],
      [3, 'Solve tan 2x = 1.5 for 0° ≤ x ≤ 180°.', '2x = 56.31° or 236.31°\nx = 28.2° or x = 118.2°'],
      [3, 'Simplify tan x + [[1|tan x]].', 'tan x + [[1|tan x]] = [[sin x|cos x]] + [[cos x|sin x]]\n= [[sin^{2} x + cos^{2} x|sin x cos x]]\n= [[1|sin x cos x]]'],
      [3, 'The angle θ is obtuse and sin θ = [[1|3]]. Find the exact values of cos θ and tan θ.', 'cos^{2} θ = 1 − [[1|9]] = [[8|9]]\nθ is obtuse, so cos θ = −[[2√2|3]]\ntan θ = [[1|3]] ÷ (−[[2√2|3]]) = −[[√2|4]]'],
      [3, 'For y = 4 − 3 cos 2x, state the greatest value of y, the least value of y, and the period in radians.', 'cos 2x lies between −1 and 1\nGreatest: 4 + 3 = 7. Least: 4 − 3 = 1.\nPeriod = [[2π|2]] = π']
    ] },
  { id: 'binomial', name: 'Binomial expansion', sym: '(a+b)ⁿ', blurb: 'Expanding brackets, coefficients and unknown constants',
    facts: ['(a + b)^{n} has terms ^{n}C_{r} a^{n−r}b^{r}, for r = 0 to n', '^{n}C_{r} = [[n!|r!(n − r)!]], which is also in Pascal’s triangle', 'The powers of a and b always add up to n', 'Keep the whole term in its bracket: (−3x)^{2} = 9x^{2}'],
    qs: [
      [2, 'Find the coefficient of x^{2} in the expansion of (2 − 3x)^{5}.', '^{5}C_{2} × 2^{3} × (−3)^{2} = 10 × 8 × 9 = 720'],
      [3, 'Find the term independent of x in the expansion of (x^{2} + [[2|x]])^{6}.', 'General term: ^{6}C_{r} (x^{2})^{6−r}([[2|x]])^{r} has power 12 − 3r\n12 − 3r = 0 gives r = 4\n15 × 2^{4} = 240'],
      [4, 'The coefficient of x^{2} in the expansion of (1 + ax)(2 + x)^{5} is 200. Find the value of a.', '(2 + x)^{5} = 32 + 80x + 80x^{2} + …\nCoefficient of x^{2}: 80 + 80a = 200\na = [[3|2]]'],
      [3, 'Find the first three terms, in ascending powers of x, in the expansion of (1 + 2x)^{6}.', '^{6}C_{1} × 2x = 12x\n^{6}C_{2} × (2x)^{2} = 15 × 4x^{2} = 60x^{2}\n1 + 12x + 60x^{2}'],
      [4, 'The coefficient of x^{2} in the expansion of (2 + kx)^{4} is 96, where k > 0. Find the value of k.', '^{4}C_{2} × 2^{2} × k^{2} = 24k^{2}\n24k^{2} = 96, so k^{2} = 4\nk > 0, so k = 2']
    ] },
  { id: 'apgp', name: 'AP & GP', sym: 'Σ', blurb: 'Arithmetic and geometric progressions',
    facts: ['Arithmetic: u_{n} = a + (n − 1)d, S_{n} = [[n|2]](2a + (n − 1)d)', 'Geometric: u_{n} = ar^{n−1}, S_{n} = [[a(1 − r^{n})|1 − r]]', 'Sum to infinity = [[a|1 − r]], only when |r| < 1', 'Three terms x, y, z in GP: y^{2} = xz. In AP: 2y = x + z'],
    qs: [
      [4, 'The third term of an arithmetic progression is 11 and the eighth term is 31. Find the sum of the first 20 terms.', '5d = 20, so d = 4 and a = 11 − 8 = 3\nS_{20} = 10(2 × 3 + 19 × 4) = 820'],
      [4, 'A geometric progression has first term 54 and fourth term 16. Find the common ratio and the sum to infinity.', 'r^{3} = [[16|54]] = [[8|27]], so r = [[2|3]]\nSum to infinity = 54 ÷ (1 − [[2|3]]) = 162'],
      [4, 'An arithmetic progression has first term 5 and common difference 3. Find the least number of terms whose sum is more than 500.', 'S_{n} = [[n|2]](10 + 3(n − 1)) = [[n(3n + 7)|2]]\nS_{17} = 493 and S_{18} = 549\nSo 18 terms are needed'],
      [4, 'The first three terms of a geometric progression are x, x + 4 and x + 12. Find x and the common ratio.', '(x + 4)^{2} = x(x + 12)\nx^{2} + 8x + 16 = x^{2} + 12x, so x = 4\nThe terms are 4, 8, 16, so the ratio is 2'],
      [5, 'An arithmetic progression has first term 3 and common difference d, where d ≠ 0. Its 1st, 2nd and 5th terms are the first three terms of a geometric progression. Find d.', 'The terms are 3, 3 + d and 3 + 4d\n(3 + d)^{2} = 3(3 + 4d)\nd^{2} = 6d and d ≠ 0, so d = 6\nCheck: 3, 9, 27 has ratio 3']
    ] },
  { id: 'differentiation', name: 'Differentiation', sym: 'dy/dx', blurb: 'Gradients, tangents, stationary points and rates of change',
    facts: ['y = x^{n} gives [[dy|dx]] = nx^{n−1}', 'Chain rule: y = (ax + b)^{n} gives [[dy|dx]] = an(ax + b)^{n−1}', 'Stationary point: [[dy|dx]] = 0. Second derivative > 0 is a minimum, < 0 a maximum.', 'Gradient of the normal = −1 ÷ gradient of the tangent', 'Connected rates: [[dy|dt]] = [[dy|dx]] × [[dx|dt]]'],
    qs: [
      [3, 'Given y = 4x^{3} − [[6|x]] + 2√x, find [[dy|dx]].', 'y = 4x^{3} − 6x^{−1} + 2x^{1/2}\n[[dy|dx]] = 12x^{2} + [[6|x^{2}]] + [[1|√x]]'],
      [5, 'Find the stationary points of y = x^{3} − 3x^{2} − 9x + 5 and determine their nature.', '[[dy|dx]] = 3x^{2} − 6x − 9 = 3(x − 3)(x + 1) = 0\nx = 3, y = −22 and x = −1, y = 10\nSecond derivative = 6x − 6: 12 at x = 3, −12 at x = −1\n(3, −22) is a minimum and (−1, 10) is a maximum'],
      [4, 'Find the equation of the tangent to y = (2x − 1)^{3} at the point where x = 1.', 'At x = 1, y = 1\n[[dy|dx]] = 6(2x − 1)^{2} = 6\ny − 1 = 6(x − 1)\ny = 6x − 5'],
      [3, 'The radius of a circle increases at 0.2 cm per second. Find the rate at which the area increases when the radius is 5 cm.', 'A = πr^{2}, so [[dA|dr]] = 2πr = 10π\n[[dA|dt]] = 10π × 0.2 = 2π\nAbout 6.28 cm^{2} per second'],
      [5, 'Find the equation of the normal to y = √(4x + 1) at the point where x = 2.', 'At x = 2, y = 3\n[[dy|dx]] = [[2|√(4x + 1)]] = [[2|3]], so the normal has gradient −[[3|2]]\ny − 3 = −[[3|2]](x − 2)\ny = −[[3|2]]x + 6']
    ] },
  { id: 'integration', name: 'Integration', sym: '∫', blurb: 'Areas, volumes and finding a curve from its gradient',
    facts: ['∫x^{n} dx = [[x^{n+1}|n + 1]] + c, for n ≠ −1', '∫(ax + b)^{n} dx = [[(ax + b)^{n+1}|a(n + 1)]] + c', 'Area under a curve = ∫y dx between the limits', 'Volume about the x-axis = π∫y^{2} dx', 'Volume about the y-axis = π∫x^{2} dy'],
    qs: [
      [3, 'Find ∫(6x^{2} − [[4|x^{2}]] + 3) dx.', '= 2x^{3} + [[4|x]] + 3x + c'],
      [4, 'A curve has [[dy|dx]] = 3√x − 2 and passes through (4, 5). Find the equation of the curve.', 'y = 2x^{3/2} − 2x + c\nAt (4, 5): 16 − 8 + c = 5, so c = −3\ny = 2x^{3/2} − 2x − 3'],
      [4, 'Find the area enclosed by the curve y = 6x − x^{2} and the x-axis.', 'The curve crosses the axis at x = 0 and x = 6\nArea = [3x^{2} − [[x^{3}|3]]] from 0 to 6\n= 108 − 72 = 36'],
      [4, 'Evaluate the integral of [[1|√(2x + 1)]] from x = 0 to x = 4.', '∫(2x + 1)^{−1/2} dx = √(2x + 1)\n= √9 − √1 = 2'],
      [4, 'The region under y = x^{2} + 1 from x = 0 to x = 1 is rotated through 360° about the x-axis. Find the exact volume.', 'V = π∫(x^{4} + 2x^{2} + 1) dx from 0 to 1\n= π([[1|5]] + [[2|3]] + 1)\n= [[28π|15]]']
    ] }
];

/* Answer choices for each practice question. The first is always the right one; the app shuffles them. */
const CHOICES = {
 "quadratics": [
  [
   "(x − 4)^{2} + 5, least value 5 at x = 4",
   "(x − 4)^{2} + 37, least value 37 at x = 4",
   "(x − 8)^{2} + 5, least value 5 at x = 8",
   "(x + 4)^{2} + 5, least value 5 at x = −4"
  ],
  [
   "k = ±8",
   "k = ±4",
   "k = 8 only",
   "k = ±16"
  ],
  [
   "x = ±2, ±3",
   "x = 4, 9",
   "x = 2, 3 only",
   "x = ±4, ±9"
  ],
  [
   "−2 < k < 6",
   "k < −2 or k > 6",
   "−6 < k < 2",
   "−4 < k < 4"
  ],
  [
   "(2, 3) and (−[[6|5]], −[[17|5]])",
   "(2, 3) and ([[6|5]], [[7|5]])",
   "(−2, −5) and ([[6|5]], [[7|5]])",
   "(3, 5) and (−2, −5)"
  ]
 ],
 "functions": [
  [
   "f(x) ≥ −5, f^{−1}(x) = 3 + √(x + 5), x ≥ −5",
   "f(x) ≥ −5, f^{−1}(x) = 3 − √(x + 5), x ≥ −5",
   "f(x) ≥ 3, f^{−1}(x) = 3 + √(x + 5), x ≥ 3",
   "f(x) ≥ 4, f^{−1}(x) = 3 + √(x − 4), x ≥ 4"
  ],
  [
   "x = 4 or −1",
   "x = 4 only",
   "x = ±5",
   "x = 1 or −4"
  ],
  [
   "[[2x + 1|x − 3]]",
   "[[x − 2|3x + 1]]",
   "[[2x − 1|x + 3]]",
   "[[3x − 1|x + 2]]"
  ],
  [
   "(3, 9)",
   "(5, 9)",
   "(3, 6)",
   "(4, 9)"
  ],
  [
   "k = −2",
   "k = 2",
   "k = 0",
   "k = −4"
  ]
 ],
 "coordinate": [
  [
   "3x + 2y = 20",
   "2x − 3y = −4",
   "3x − 2y = 4",
   "2x + 3y = 20"
  ],
  [
   "Centre (3, −2), radius 5",
   "Centre (−3, 2), radius 5",
   "Centre (3, −2), radius 25",
   "Centre (6, −4), radius √12"
  ],
  [
   "y = −2x + 10",
   "y = 2x − 6",
   "y = [[1|2]]x",
   "y = −[[1|2]]x + 4"
  ],
  [
   "(x − 2)^{2} + (y − 7)^{2} = 25",
   "(x − 2)^{2} + (y − 7)^{2} = 100",
   "(x + 2)^{2} + (y + 7)^{2} = 25",
   "(x − 3)^{2} + (y − 4)^{2} = 25"
  ],
  [
   "c = ±5",
   "c = ±√5",
   "c = 5 only",
   "c = ±25"
  ]
 ],
 "circular": [
  [
   "Arc 9.6 cm, area 38.4 cm^{2}",
   "Arc 9.6 cm, area 76.8 cm^{2}",
   "Arc 6.67 cm, area 38.4 cm^{2}",
   "Arc 19.2 cm, area 38.4 cm^{2}"
  ],
  [
   "1.5 rad, area 27 cm^{2}",
   "3.5 rad, area 63 cm^{2}",
   "2.5 rad, area 45 cm^{2}",
   "1.5 rad, area 54 cm^{2}"
  ],
  [
   "[[50π|3]] − 25√3",
   "[[50π|3]] − 25",
   "[[100π|3]] − 25√3",
   "[[50π|3]] + 25√3"
  ],
  [
   "28 cm",
   "12 cm",
   "20 cm",
   "24 cm"
  ],
  [
   "17.1 cm^{2}",
   "26.2 cm^{2}",
   "43.3 cm^{2}",
   "69.5 cm^{2}"
  ]
 ],
 "trigonometry": [
  [
   "60°, 300°",
   "60°, 120°",
   "30°, 330°",
   "60° only"
  ],
  [
   "28.2°, 118.2°",
   "28.2° only",
   "56.3°, 236.3°",
   "28.2°, 151.8°"
  ],
  [
   "[[1|sin x cos x]]",
   "1",
   "sin x cos x",
   "[[2|sin x cos x]]"
  ],
  [
   "cos θ = −[[2√2|3]], tan θ = −[[√2|4]]",
   "cos θ = [[2√2|3]], tan θ = [[√2|4]]",
   "cos θ = −[[2|3]], tan θ = −[[1|2]]",
   "cos θ = −[[2√2|3]], tan θ = [[√2|4]]"
  ],
  [
   "Greatest 7, least 1, period π",
   "Greatest 7, least 1, period 2π",
   "Greatest 4, least −3, period π",
   "Greatest 7, least 1, period 4π"
  ]
 ],
 "binomial": [
  [
   "720",
   "−720",
   "90",
   "1080"
  ],
  [
   "240",
   "160",
   "60",
   "15"
  ],
  [
   "a = [[3|2]]",
   "a = [[5|2]]",
   "a = [[15|4]]",
   "a = [[2|3]]"
  ],
  [
   "1 + 12x + 60x^{2}",
   "1 + 12x + 30x^{2}",
   "1 + 12x + 15x^{2}",
   "1 + 6x + 15x^{2}"
  ],
  [
   "k = 2",
   "k = 4",
   "k = 8",
   "k = √24"
  ]
 ],
 "apgp": [
  [
   "820",
   "780",
   "860",
   "800"
  ],
  [
   "r = [[2|3]], sum 162",
   "r = [[2|3]], sum 90",
   "r = [[8|27]], sum 74.1",
   "r = [[3|2]], no sum to infinity"
  ],
  [
   "18",
   "17",
   "19",
   "166"
  ],
  [
   "x = 4, ratio 2",
   "x = 2, ratio 3",
   "x = 8, ratio 1.5",
   "x = 4, ratio 4"
  ],
  [
   "d = 6",
   "d = 2",
   "d = 3",
   "d = 12"
  ]
 ],
 "differentiation": [
  [
   "12x^{2} + [[6|x^{2}]] + [[1|√x]]",
   "12x^{2} − [[6|x^{2}]] + [[1|√x]]",
   "12x^{2} + [[6|x^{2}]] + √x",
   "12x^{2} − 6 + [[1|√x]]"
  ],
  [
   "Minimum (3, −22), maximum (−1, 10)",
   "Maximum (3, −22), minimum (−1, 10)",
   "Minimum (−3, −22), maximum (1, 10)",
   "Minimum (1, −6), maximum (−3, −22)"
  ],
  [
   "y = 6x − 5",
   "y = 3x − 2",
   "y = 6x + 1",
   "y = 2x − 1"
  ],
  [
   "2π cm^{2} per second",
   "π cm^{2} per second",
   "10π cm^{2} per second",
   "0.4π cm^{2} per second"
  ],
  [
   "y = −[[3|2]]x + 6",
   "y = [[2|3]]x + [[5|3]]",
   "y = [[3|2]]x",
   "y = −[[3|2]]x + 3"
  ]
 ],
 "integration": [
  [
   "2x^{3} + [[4|x]] + 3x + c",
   "2x^{3} − [[4|x]] + 3x + c",
   "12x + [[8|x^{3}]] + c",
   "2x^{3} + [[4|x]] + c"
  ],
  [
   "y = 2x^{3/2} − 2x − 3",
   "y = 2x^{3/2} − 2x + 5",
   "y = 3x^{3/2} − 2x − 11",
   "y = 2x^{3/2} − 2x"
  ],
  [
   "36",
   "108",
   "72",
   "18"
  ],
  [
   "2",
   "4",
   "3",
   "1"
  ],
  [
   "[[28π|15]]",
   "[[4π|3]]",
   "[[28|15]]",
   "[[8π|15]]"
  ]
 ]
};

/* Marks for each question, so the question buttons work before a PDF is opened */
const MARKS = {
  'm20-12': [3,4,4,4,5,5,6,6,8,10,9,11],
  'm21-12': [5,4,4,5,6,7,8,7,9,8,12],
  'm22-12': [4,5,6,6,6,8,7,8,8,8,9],
  'm23-12': [4,4,4,5,6,6,8,8,9,10,11],
  'm24-12': [3,4,5,6,6,5,6,8,9,12,11],
  'm25-12': [4,5,6,6,6,6,7,7,9,9,10],
  's20-11': [4,5,5,5,6,6,6,6,9,11,12],
  's20-12': [5,5,5,5,6,6,7,8,8,9,11],
  's20-13': [4,4,4,4,6,7,8,9,9,9,11],
  's21-11': [4,5,6,3,4,5,5,10,11,8,14],
  's21-12': [4,5,4,5,6,4,5,8,6,7,10,11],
  's21-13': [3,4,6,6,6,6,7,7,9,10,11],
  's22-11': [4,5,6,6,7,8,9,8,10,12],
  's22-12': [4,4,4,5,9,5,6,8,7,13,10],
  's22-13': [4,3,5,5,7,8,7,8,8,10,10],
  's23-11': [3,6,4,4,5,5,5,8,6,11,9,9],
  's23-12': [3,4,3,3,4,6,11,12,8,13,8],
  's23-13': [4,4,6,7,7,7,8,10,10,12],
  'm26-12': [5,7,6,6,7,8,7,6,4,8,11],
  's24-11': [5,6,5,3,6,7,8,8,6,8,13],
  's24-12': [3,5,6,7,9,9,8,10,8,10],
  's24-13': [4,5,6,6,7,7,7,8,8,8,9],
  's25-11': [4,6,7,5,7,9,9,8,8,12],
  's25-12': [4,4,4,5,5,6,7,9,12,10,9],
  's25-13': [4,4,4,6,6,6,7,8,9,11,10],
  's25-15': [4,5,5,5,6,8,9,11,13,9],
  's26-11': [4,5,3,5,5,6,8,8,11,11,9],
  's26-12': [3,7,6,7,7,4,10,11,11,9],
  's26-13': [5,4,7,7,8,7,6,5,7,7,12],
  's26-15': [5,3,6,6,6,4,7,5,8,7,9,9],
  'w20-11': [3,4,3,3,5,5,6,7,8,10,9,12],
  'w20-12': [4,5,5,5,6,6,7,7,9,10,11],
  'w20-13': [4,5,5,5,5,6,7,8,9,9,12],
  'w21-11': [5,5,4,6,5,7,9,10,12,12],
  'w21-12': [4,5,5,4,6,5,6,8,6,7,11,8],
  'w21-13': [4,5,5,5,7,8,8,10,12,11],
  'w22-11': [3,6,5,6,6,6,7,8,8,10,10],
  'w22-12': [6,5,5,4,5,9,7,7,8,8,11],
  'w22-13': [3,6,6,5,6,5,7,7,9,10,11],
  'w23-11': [4,4,3,6,6,7,7,9,9,11,9],
  'w23-12': [4,2,6,6,6,8,9,8,9,7,10],
  'w23-13': [4,4,7,7,7,7,7,5,8,9,10],
  'w24-11': [4,4,5,5,7,7,8,8,8,8,11],
  'w24-12': [5,5,5,6,10,6,8,10,10,10],
  'w24-13': [3,2,6,4,8,5,10,9,7,9,12],
  'w25-11': [4,5,5,6,7,7,8,7,8,7,11],
  'w25-12': [5,3,5,6,8,9,11,11,8,9],
  'w25-13': [5,6,3,6,5,8,4,8,8,9,13],
  'w25-15': [5,5,3,7,3,7,8,7,7,9,14]
};
