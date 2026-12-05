/* Anvora live reel edit: the raw clip plays in the page and GSAP edits it in real time.
   A master GSAP timeline is driven by the video's own clock: titles, cards, canvas backgrounds,
   punch-ins, the grade, a cutout layer for words behind the head and Web Audio sound hits.
   A Customise panel changes the edit live: colour, grade, captions, motion, timing, sound and shots. */
(function () {
  var BASE = '/videos/reel-edit/';
  var ID = 'prc';
  var BADGE = 'Edited live with GSAP';
  var DUR = 502.96;
  var SW = 1920, SH = 1080;
  var SRC = (window.VE_SRC_OVERRIDE || {})['prc'] || 'prc/raw720.mp4', STREAM = true;
  var ACCENT = { red: '#e3121b', ism: '#1d3cc0', doc: '#ff5a36', min: '#f5b82e', kal: '#e3141b', gls: '#8b6cf0', prc: '#8b6cf0' }[ID] || '#e3121b';
  var VEBG;
  function VEC(el) { var c = el.getContext('2d'); c.scale(el.width / SW, el.height / SH); return c; }
  var PRC_DUR = 502.96;
var PRC_SFX = [{"src": "whoosh-short.mp3", "at": -0.04, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 4.15, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 8.0, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 8.73, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.97, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 9.57, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 10.17, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 11.32, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 15.91, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 20.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 21.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 25.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 26.12, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 26.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 34.2, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-cinematic.mp3", "at": 40.34, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 40.87, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 49.66, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 53.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 59.3, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 61.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 70.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 71.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 72.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 73.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-cinematic.mp3", "at": 93.77, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 94.3, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 97.35, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 101.2, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 101.61, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 103.68, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 104.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 105.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 107.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 115.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 123.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 124.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 124.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 125.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 137.02, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 139.1, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 142.1, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 146.28, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 147.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 151.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 153.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 156.16, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 160.8, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 164.9, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 165.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 166.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 167.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 168.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 188.68, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 189.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 190.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 191.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 194.28, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 195.15, "vol": 0.12, "dur": 0.8, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 202.73, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 203.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 203.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 204.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-cinematic.mp3", "at": 217.86, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 218.39, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 221.85, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 222.27, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 223.47, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 224.47, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 227.48, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 227.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 227.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 227.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 232.55, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 235.54, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 237.23, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 238.5, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 248.36, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 257.35, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 259.85, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 263.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 264.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 266.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 269.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 279.03, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 281.53, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 281.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 282.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 283.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 284.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 291.71, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 297.05, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 302.9, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 303.97, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 305.3, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 309.25, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-cinematic.mp3", "at": 312.73, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 313.26, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 314.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 315.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 316.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 317.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 322.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 326.05, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 335.34, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 335.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 337.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 337.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 338.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 339.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 351.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 352.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 353.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 355.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 362.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 366.35, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 366.83, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 368.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 369.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 371.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 374.28, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 374.95, "vol": 0.12, "dur": 0.8, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 382.21, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 386.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 387.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 387.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 388.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 390.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 391.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 392.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 393.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 400.2, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 404.45, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 413.91, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 418.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 419.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 422.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 435.38, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 463.86, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 479.69, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 481.77, "vol": 0.1, "dur": null, "fade": 0}];
var PRC_CAPS = [[0.0, 1.5, "Practice makes a man perfect.", 0], [1.5, 2.6, "But what about video editors?", 0], [2.6, 3.98, "It's true for you too.", 0], [3.98, 4.4, "No matter how many tutorials you watch", 0], [4.4, 5.32, "No matter how many tutorials you watch", 1], [6.44, 8.18, "your skills won't improve unless you practice.", 1], [8.18, 8.38, "your skills won't improve unless you practice.", 0], [8.38, 10.92, "Every great athlete, celebrity, content creator", 0], [10.92, 13.72, "or video editor practices a lot", 0], [13.72, 15.7, "which is what makes their work look effortless on screen.", 0], [15.7, 18.62, "I've been doing content creation and freelancing for six years.", 0], [18.62, 20.58, "It's hard to manage both", 0], [20.58, 22.06, "but with the right practice routine", 0], [22.06, 24.14, "you can practice well in very little time", 0], [24.14, 27.15, "which saves you time and helps you earn more.", 0], [27.15, 27.26, "which saves you time and helps you earn more.", 1], [27.26, 28.46, "I know you have some questions.", 1], [28.46, 29.94, "Where do you get footage?", 1], [29.94, 31.6, "What should the workflow be?", 1], [31.6, 34.38, "How do you design your own practice routine?", 1], [34.38, 34.6, "How do you design your own practice routine?", 0], [34.6, 36.86, "Don't worry, I'll answer every question in this video", 0], [36.86, 40.32, "starting with the first stage of practice: recreation.", 0], [43.46, 43.71, "Edit videos in different styles and you'll learn", 1], [43.71, 45.6, "Edit videos in different styles and you'll learn", 0], [45.6, 49.66, "which styles you really enjoy.", 0], [49.66, 51.6, "That's how you find your niche.", 0], [51.6, 54.15, "Then try to copy a creator's video", 0], [54.15, 54.46, "Then try to copy a creator's video", 1], [54.46, 57.6, "frame by frame, cut by cut", 1], [57.6, 59.48, "and your editing techniques get polished.", 1], [59.48, 59.72, "and your editing techniques get polished.", 0], [59.72, 61.76, "A video that looked simple", 0], [61.76, 63.6, "shows its small details", 0], [63.6, 65.6, "when you try to recreate it", 0], [65.6, 66.96, "details you missed the first time.", 0], [66.96, 70.34, "After copying it exactly", 0], [70.34, 71.6, "you'll notice your version isn't quite there.", 0], [71.6, 74.0, "Maybe it is the smoothness, a graphic", 0], [74.0, 75.6, "or a text animation.", 0], [75.6, 77.72, "You only see these gaps clearly", 0], [77.72, 79.44, "when you try an exact recreation.", 0], [79.44, 81.14, "If you're a beginner, that's your roadmap.", 0], [82.52, 83.6, "For intermediates, your mistakes", 0], [83.6, 85.7, "are your roadmap. Note them down and practice.", 0], [85.7, 89.52, "But if you only keep copying, the new ideas stop coming", 0], [89.52, 90.66, "which hurts in client work.", 0], [91.62, 93.85, "So the next step is very important.", 0], [93.85, 93.98, "So the next step is very important.", 1], [93.98, 96.98, "Stage 2: practice your creativity and ideation.", 1], [96.98, 97.18, "It's a simple rule: you create what you consume.", 1], [97.18, 97.6, "It's a simple rule: you create what you consume.", 0], [97.6, 99.66, "It's a simple rule: you create what you consume.", 1], [99.66, 100.96, "So you need to consume better.", 1], [101.82, 103.36, "This is called taste-maxing.", 0], [103.36, 106.88, "A gamer watches real gameplay, not just tutorials", 0], [106.88, 109.52, "to learn the strategies and tricks the pros use.", 0], [109.52, 113.6, "Watch more of the content you want to edit", 0], [113.6, 115.08, "and don't just watch it passively.", 0], [115.08, 118.22, "Watch every video with a creative eye.", 0], [118.22, 120.48, "Yes, it will spoil your viewing a little.", 0], [120.48, 122.3, "But when you watch something really good", 0], [122.3, 123.38, "it's fun.", 0], [123.38, 125.2, "Slowly, you'll decode the editing decisions", 0], [125.2, 126.52, "in every video you watch.", 0], [127.36, 129.3, "And with that skill, you'll see", 0], [129.3, 132.16, "how to improve your own videos.", 0], [132.16, 133.3, "Now let's talk about footage", 0], [133.3, 134.54, "because it's the most common problem.", 0], [134.54, 136.88, "You want to practice, but where do you get footage?", 0], [138.38, 139.01, "You can start with this video.", 1], [139.01, 139.35, "You can start with this video.", 0], [139.35, 140.92, "You can start with this video.", 1], [140.92, 142.04, "The footage is in the description.", 1], [142.04, 142.28, "Copy my style or make it better.", 1], [142.28, 144.24, "Copy my style or make it better.", 0], [144.24, 145.76, "You have full freedom.", 0], [145.76, 149.9, "For other niches, ask small creators in that niche for their", 0], [149.9, 150.8, "raw footage.", 0], [150.8, 155.44, "They share it happily: they get a free edit and you get practice.", 0], [155.44, 159.64, "Just make sure you get real feedback on what worked and what", 0], [159.64, 160.54, "did not.", 0], [160.54, 161.05, "If that doesn't work, take a simple podcast clip and edit it", 0], [161.05, 163.82, "If that doesn't work, take a simple podcast clip and edit it", 1], [163.82, 164.72, "in your style.", 1], [164.72, 165.08, "Podcasts train the fundamentals: talking-head cuts, B-roll", 1], [165.08, 169.46, "Podcasts train the fundamentals: talking-head cuts, B-roll", 0], [169.46, 170.52, "and captions.", 0], [170.52, 175.22, "Keep the colors, graphics and animations in the style you're practicing.", 0], [175.22, 178.72, "If your taste is good and you watch a lot in your niche", 0], [178.72, 181.4, "clients will picture their own videos in that style.", 0], [181.4, 184.07, "So whatever the clip, practice your niche's fonts, design", 0], [184.07, 185.04, "colors and animation.", 0], [185.84, 188.32, "That gives you the best chance of being hired.", 0], [188.32, 194.12, "For fonts and typography, use your brain, AI, or watch this video", 0], [194.12, 198.38, "honestly the best video on typography in the known universe.", 0], [198.38, 199.4, "Maybe I'm just biased.", 0], [199.4, 202.62, "One more thing: when you get footage, organize it properly.", 0], [202.62, 205.44, "Keep raw footage, B-roll and final exports separate.", 0], [205.44, 208.12, "Build the habit early, because as your client work grows", 0], [208.12, 211.14, "messy files become your biggest waste of time.", 0], [211.14, 214.08, "Without structure, your growth will be slow.", 0], [214.08, 216.22, "And I don't like wasting time", 0], [216.22, 217.88, "which brings us to the next point:", 0], [217.88, 217.94, "practice speed.", 0], [217.94, 218.92, "practice speed.", 1], [219.72, 219.93, "Look, there are three things to practice:", 1], [219.93, 221.93, "Look, there are three things to practice:", 0], [221.93, 222.02, "Look, there are three things to practice:", 1], [222.02, 225.5, "working speed, creativity and, most important, efficiency.", 1], [225.5, 225.85, "It's important to understand them separately.", 1], [225.85, 227.44, "It's important to understand them separately.", 0], [227.44, 227.56, "If one slips, the whole thing falls out of balance.", 0], [227.56, 230.06, "If one slips, the whole thing falls out of balance.", 1], [230.06, 230.19, "Fancy effects and good design make videos beautiful", 1], [230.19, 232.56, "Fancy effects and good design make videos beautiful", 0], [232.56, 232.8, "but big projects need speed.", 0], [232.8, 235.72, "but big projects need speed.", 1], [235.72, 237.66, "Here I'm talking about your working speed.", 0], [237.66, 241.78, "I handle client work and post regularly on Instagram and YouTube", 0], [241.78, 243.66, "so I work very fast.", 0], [243.66, 245.26, "This topic deserves its own video", 0], [245.26, 248.14, "but here are the basics every editor should know.", 0], [248.14, 250.44, "The longest step in editing is cutting and aligning:", 0], [250.44, 253.1, "pulling the best takes out of the whole recording", 0], [253.1, 254.84, "which honestly takes a lot of time.", 0], [254.84, 257.64, "But there's one thing that makes it easier:", 0], [257.64, 258.96, "the audio waveform.", 1], [258.96, 260.04, "Learn to read it.", 1], [260.04, 262.36, "Say someone recorded several takes of one line", 0], [262.36, 264.28, "and you need the best one.", 0], [264.28, 266.38, "Don't listen to every take.", 0], [266.38, 268.24, "Look at the waveforms: parts that look alike", 0], [268.24, 269.6, "have the same content.", 0], [269.6, 271.22, "Just check the second-last and last takes.", 0], [271.22, 273.08, "By then the line has become a habit", 0], [273.08, 274.5, "so those are usually the best takes.", 0], [274.5, 276.5, "Your cutting and aligning gets much faster.", 0], [276.5, 278.66, "But the most important point is next:", 0], [279.48, 281.3, "embrace the flow.", 1], [281.3, 281.4, "Don't overthink. Don't stop to doubt.", 1], [281.4, 282.2, "Don't overthink. Don't stop to doubt.", 0], [282.2, 284.52, "No idea? Take a reference.", 0], [284.52, 286.68, "Just don't stop while editing.", 0], [286.68, 288.1, "Stop for a while and your flow breaks", 0], [288.1, 291.26, "and the longer the break, the longer each shot takes.", 0], [291.26, 293.1, "Practice keyboard shortcuts.", 0], [293.1, 294.4, "I even have shortcuts on my mouse.", 0], [294.4, 295.8, "Take a simple task, like nesting a clip.", 0], [295.8, 296.7, "Normally it takes three steps.", 0], [302.5, 303.08, "Now watch me do it.", 1], [303.08, 303.46, "Now watch me do it.", 0], [304.62, 305.15, "In Premiere, you set this up in Keyboard Shortcuts.", 1], [305.15, 305.55, "In Premiere, you set this up in Keyboard Shortcuts.", 0], [305.55, 307.1, "In Premiere, you set this up in Keyboard Shortcuts.", 1], [307.1, 309.43, "It makes your workflow more efficient.", 1], [309.43, 309.56, "It makes your workflow more efficient.", 0], [309.56, 311.42, "And the most important point of this video is efficiency", 0], [311.42, 312.84, "so listen carefully.", 0], [312.84, 314.5, "Stage 5: workflow efficiency.", 1], [314.5, 314.81, "When we edit, we change small things and keep watching them again", 1], [314.81, 318.74, "When we edit, we change small things and keep watching them again", 0], [318.74, 320.82, "which wastes a lot of time.", 0], [320.82, 323.2, "That's why long-form editors are respected in the market:", 0], [323.2, 326.23, "they structure their workflow to work faster.", 1], [326.23, 326.3, "they structure their workflow to work faster.", 0], [326.3, 327.94, "A short is only a minute long", 0], [327.94, 329.08, "so spending four hours on it", 0], [329.08, 329.98, "doesn't hurt much.", 0], [329.98, 333.52, "So structure your workflow first, so you don't repeat the", 0], [333.52, 334.42, "same work.", 0], [334.42, 335.36, "Make a sequence:", 0], [335.36, 335.42, "first color, then the rough cut, then music, then text and graphics", 0], [335.42, 339.22, "first color, then the rough cut, then music, then text and graphics", 1], [339.22, 340.71, "and at the end, SFX and finishing.", 1], [340.71, 341.6, "and at the end, SFX and finishing.", 0], [341.6, 345.62, "Your video won't look right until every step is done", 0], [345.62, 347.34, "so judge it at the end.", 0], [347.34, 349.78, "And use effect presets for your animations.", 0], [349.78, 351.82, "That's why I said to pick a niche:", 0], [351.82, 354.02, "if you handle several clients in one niche", 0], [354.02, 358.32, "you can reuse the same presets in 60–70% of your videos.", 0], [358.32, 361.06, "So use a set of animations again and again", 0], [361.06, 362.92, "play with them and make your own.", 0], [362.92, 363.15, "You can go a step further and build an asset timeline", 0], [363.15, 366.12, "You can go a step further and build an asset timeline", 1], [366.12, 366.53, "where you store assets with their sound effects and motion.", 1], [366.53, 370.34, "where you store assets with their sound effects and motion.", 0], [370.34, 373.92, "In the next project, just drag, drop and you are good to go.", 0], [373.92, 377.18, "These impact frames and camera transitions with SFX, for example", 0], [377.18, 380.68, "live on a separate timeline, ready to apply.", 0], [381.94, 383.32, "Here's a tip you'll only get on my channel:", 0], [383.32, 386.12, "some After Effects effects are much heavier than others", 0], [386.12, 390.42, "like CC Glass, Camera Lens Blur and Turbulent Displace.", 0], [390.42, 395.74, "Use Fast Box Blur, Turbulent Noise or a looping texture instead.", 0], [395.74, 398.06, "It keeps your project lighter", 0], [398.06, 399.86, "which means smoother playback.", 0], [399.86, 400.45, "When you add a new effect in After Effects, check if it runs", 0], [400.45, 403.28, "When you add a new effect in After Effects, check if it runs", 1], [403.28, 404.63, "on the CPU or GPU", 1], [404.63, 404.74, "on the CPU or GPU", 0], [404.74, 409.58, "then choose effects that suit your machine.", 0], [409.58, 412.81, "These are small optimizations, but when you edit several", 0], [412.81, 413.82, "videos a day", 0], [413.82, 415.56, "minutes become hours.", 0], [415.56, 418.62, "Just remember: practice only works when it is consistent.", 0], [418.62, 420.98, "Practicing five hours one day, then taking ten days off", 0], [420.98, 423.08, "won't work.", 0], [423.08, 425.82, "Practice 30–40 minutes every day.", 0], [425.82, 431.16, "Follow one rule: if you skip a day, don't skip the next.", 0], [431.16, 434.56, "Never skip two days in a row.", 0], [434.56, 438.08, "When I watch my old videos, I feel they could be better.", 0], [439.0, 440.62, "That's part of the process.", 0], [440.62, 443.96, "If you can see the flaws in your earlier videos", 0], [443.96, 446.54, "your practice routine is working.", 0], [446.54, 449.14, "To build your own practice routine, follow this simple framework:", 0], [449.14, 452.82, "first recreation, then ideation", 0], [452.82, 455.94, "build your speed, work on your creativity", 0], [456.78, 460.78, "and finally make your projects and workflow efficient.", 0], [460.78, 463.82, "Subscribe, because I'm making a playlist", 0], [463.82, 467.14, "that helps you reach the top 1% of editors.", 0], [467.14, 469.82, "Lots of important topics are already covered", 0], [469.82, 472.02, "and I don't want you to miss the next one.", 0], [472.02, 472.92, "Like the video too.", 0], [472.92, 474.82, "Maybe I make the top 1% myself.", 0], [474.82, 475.92, "Maybe I'm overthinking it.", 0], [475.92, 478.0, "Thanks for watching, everyone.", 0], [478.0, 479.64, "See you in the next one. Bye!", 0]];
var PRC_CAMS = [{"t": 0.0, "m": "full", "s0": 1.0, "s1": 1.0163, "E": [1000, 340]}, {"t": 2.711, "m": "full", "s0": 1.14, "s1": 1.1485, "E": [1000, 340]}, {"t": 4.129, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 4.2, "d": 4.1, "g": "strip", "m": "card"}, {"t": 8.3, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 11.22, "m": "full", "s0": 1.14, "s1": 1.1675, "E": [1080, 340]}, {"t": 15.807, "m": "full", "s0": 1.0, "s1": 1.0295, "E": [1000, 340]}, {"t": 20.729, "m": "full", "s0": 1.14, "s1": 1.18, "E": [1000, 340]}, {"t": 26.95, "d": 7.55, "g": "right", "crop": [705, 0, 1215, 1080], "X": 840, "Y": 110, "W": 940, "m": "card"}, {"t": 34.5, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 40.457, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 43.669, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1050, 340]}, {"t": 49.56, "m": "full", "s0": 1.0, "s1": 1.033, "E": [1050, 340]}, {"t": 53.95, "d": 5.65, "g": "frame", "m": "card"}, {"t": 59.6, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 60.31, "m": "full", "s0": 1.0, "s1": 1.0408, "E": [1000, 340]}, {"t": 67.109, "m": "full", "s0": 1.14, "s1": 1.182, "E": [1000, 340]}, {"t": 74.116, "m": "full", "s0": 1.0, "s1": 1.023, "E": [1000, 340]}, {"t": 77.953, "m": "full", "s0": 1.14, "s1": 1.1873, "E": [600, 300]}, {"t": 85.836, "m": "full", "s0": 1.0, "s1": 1.0355, "E": [1000, 340]}, {"t": 91.758, "m": "full", "s0": 1.14, "s1": 1.1528, "E": [960, 360]}, {"t": 93.885, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 97.139, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 97.4, "d": 4.1, "g": "strip", "m": "card"}, {"t": 101.5, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 103.395, "m": "full", "s0": 1.0, "s1": 1.037, "E": [1100, 330]}, {"t": 109.568, "m": "full", "s0": 1.14, "s1": 1.1765, "E": [1000, 340]}, {"t": 115.657, "m": "full", "s0": 1.0, "s1": 1.0473, "E": [1000, 340]}, {"t": 123.54, "m": "full", "s0": 1.14, "s1": 1.19, "E": [1000, 340]}, {"t": 132.382, "m": "full", "s0": 1.0, "s1": 1.0285, "E": [1000, 340]}, {"t": 137.137, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 138.972, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1120, 300]}, {"t": 139.15, "d": 3.25, "g": "frame", "m": "card"}, {"t": 142.4, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 142.434, "m": "full", "s0": 1.14, "s1": 1.1605, "E": [800, 300]}, {"t": 145.854, "m": "full", "s0": 1.0, "s1": 1.05, "E": [1000, 340]}, {"t": 155.68, "m": "full", "s0": 1.14, "s1": 1.1701, "E": [1000, 340]}, {"t": 160.702, "m": "full", "s0": 1.0, "s1": 1.05, "E": [1000, 340]}, {"t": 160.85, "d": 4.35, "g": "frame", "m": "card"}, {"t": 165.2, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 171.046, "m": "full", "s0": 1.14, "s1": 1.19, "E": [1000, 340]}, {"t": 181.515, "m": "full", "s0": 1.0, "s1": 1.0263, "E": [500, 300]}, {"t": 185.894, "m": "full", "s0": 1.14, "s1": 1.1553, "E": [450, 300]}, {"t": 188.438, "m": "full", "s0": 1.0, "s1": 1.0339, "E": [1000, 340]}, {"t": 194.08, "m": "full", "s0": 1.14, "s1": 1.1735, "E": [1000, 340]}, {"t": 199.658, "m": "full", "s0": 1.0, "s1": 1.0363, "E": [1150, 340]}, {"t": 205.706, "m": "full", "s0": 1.14, "s1": 1.1735, "E": [1000, 340]}, {"t": 211.294, "m": "full", "s0": 1.0, "s1": 1.04, "E": [1000, 340]}, {"t": 217.968, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 219.886, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 221.972, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 224.891, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 225.809, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 227.602, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 230.147, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 232.6, "d": 3.24, "g": "frame", "m": "card"}, {"t": 235.84, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 235.861, "m": "full", "s0": 1.0, "s1": 1.048, "E": [1000, 340]}, {"t": 243.869, "m": "full", "s0": 1.14, "s1": 1.1663, "E": [1000, 340]}, {"t": 248.248, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 255.338, "m": "full", "s0": 1.14, "s1": 1.169, "E": [480, 300]}, {"t": 257.4, "d": 2.75, "g": "frame", "m": "card"}, {"t": 260.15, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 260.177, "m": "full", "s0": 1.0, "s1": 1.0378, "E": [1000, 340]}, {"t": 266.475, "m": "full", "s0": 1.14, "s1": 1.1794, "E": [1000, 340]}, {"t": 273.04, "m": "full", "s0": 1.0, "s1": 1.0367, "E": [1000, 340]}, {"t": 279.154, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 281.364, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 287.96, "m": "full", "s0": 1.14, "s1": 1.1622, "E": [1000, 340]}, {"t": 291.666, "m": "full", "s0": 1.0, "s1": 1.0093, "E": [1000, 340]}, {"t": 293.21, "m": "full", "s0": 1.14, "s1": 1.1475, "E": [1000, 340]}, {"t": 294.461, "m": "full", "s0": 1.0, "s1": 1.0185, "E": [1000, 340]}, {"t": 297.1, "d": 6.1, "g": "left", "crop": [45, 15, 1027, 1035], "X": 130, "Y": 110, "W": 820, "m": "card"}, {"t": 303.2, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 304.095, "m": "full", "s0": 1.0, "s1": 1.0, "E": [960, 540]}, {"t": 305.096, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 305.35, "d": 4.2, "g": "frame", "m": "card"}, {"t": 309.55, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 309.601, "m": "full", "s0": 1.14, "s1": 1.1595, "E": [1000, 340]}, {"t": 312.854, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 314.773, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 320.78, "m": "full", "s0": 1.0, "s1": 1.05, "E": [1000, 340]}, {"t": 322.95, "d": 3.4, "g": "strip", "m": "card"}, {"t": 326.35, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 330.455, "m": "full", "s0": 1.14, "s1": 1.17, "E": [1000, 340]}, {"t": 335.46, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 340.674, "m": "full", "s0": 1.0, "s1": 1.0, "E": [1000, 340]}, {"t": 342.217, "m": "full", "s0": 1.0, "s1": 1.0318, "E": [1000, 340]}, {"t": 347.514, "m": "full", "s0": 1.14, "s1": 1.1794, "E": [1000, 340]}, {"t": 354.08, "m": "full", "s0": 1.0, "s1": 1.0277, "E": [1000, 340]}, {"t": 358.692, "m": "full", "s0": 1.14, "s1": 1.1879, "E": [1000, 340]}, {"t": 362.95, "d": 3.7, "g": "frame", "m": "card"}, {"t": 366.65, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 366.68, "m": "full", "s0": 1.0, "s1": 1.0442, "E": [1000, 340]}, {"t": 374.04, "m": "full", "s0": 1.14, "s1": 1.188, "E": [1000, 340]}, {"t": 382.048, "m": "full", "s0": 1.0, "s1": 1.05, "E": [500, 330]}, {"t": 390.5, "m": "full", "s0": 1.14, "s1": 1.1861, "E": [500, 330]}, {"t": 398.189, "m": "full", "s0": 1.0, "s1": 1.0108, "E": [560, 300]}, {"t": 399.983, "m": "full", "s0": 1.14, "s1": 1.19, "E": [1050, 330]}, {"t": 400.25, "d": 4.5, "g": "frame", "m": "card"}, {"t": 404.75, "m": "full", "s0": 1.0, "s1": 1.0425, "E": [1000, 340]}, {"t": 409.701, "m": "full", "s0": 1.0, "s1": 1.0358, "E": [1000, 340]}, {"t": 415.665, "m": "full", "s0": 1.14, "s1": 1.1767, "E": [1000, 340]}, {"t": 421.78, "m": "full", "s0": 1.0, "s1": 1.0261, "E": [1000, 340]}, {"t": 426.134, "m": "full", "s0": 1.14, "s1": 1.19, "E": [420, 300]}, {"t": 435.185, "m": "full", "s0": 1.0, "s1": 1.0328, "E": [1000, 340]}, {"t": 440.649, "m": "full", "s0": 1.14, "s1": 1.176, "E": [1000, 340]}, {"t": 446.655, "m": "full", "s0": 1.0, "s1": 1.0368, "E": [400, 300]}, {"t": 452.78, "m": "full", "s0": 1.14, "s1": 1.1888, "E": [400, 300]}, {"t": 460.919, "m": "full", "s0": 1.0, "s1": 1.0352, "E": [1000, 340]}, {"t": 466.78, "m": "full", "s0": 1.14, "s1": 1.1724, "E": [1000, 340]}, {"t": 472.18, "m": "full", "s0": 1.0, "s1": 1.0458, "E": [1000, 340]}, {"t": 479.813, "m": "full", "s0": 1.0, "s1": 1.0, "E": [960, 540]}];
var PRC_BEATS = [{"k": "title", "t": 0.0, "d": 2.55, "l": "Practice", "ls": "makes a man", "r": "perfect.", "times": [0.05, 0, 0.55, 0.3, 0]}, {"k": "card", "t": 4.2, "d": 4.1, "words": [["all those tutorials?", 4.5, "pr-cw", 197, 529], ["practice.", 6.3, "pr-cw is--huge", 1730, 483, "r"]]}, {"k": "rows", "t": 8.75, "d": 4.95, "side": "l", "x": 120, "y": 360, "items": [["Athletes", 8.95, "star"], ["Celebrities", 9.55, "person"], ["Content creators", 10.15, "film"], ["Video editors", 11.3, "scissors"]]}, {"k": "title", "t": 15.95, "d": 2.55, "l": "6 years", "ls": "of content creation &amp; freelancing"}, {"k": "rows", "t": 21.0, "d": 5.85, "side": "r", "x": 1370, "y": 380, "items": [["A practice routine", 21.2, "repeat"], ["Saves time", 25.0, "clock"], ["Earns more", 26.1, "bolt"]]}, {"k": "card", "t": 26.95, "d": 7.55, "words": [["Your questions", 27.6, "pr-dark", 132, 236]], "rows": [["Where do I get footage?", 28.7, "search"], ["What is the practice workflow?", 29.7, "layers"], ["How do I build my routine?", 31.7, "repeat"]], "rx": 120, "ry": 330}, {"k": "stage", "t": 40.42, "d": 3.29, "n": "1", "r": "Recreate like an artist"}, {"k": "title", "t": 49.7, "d": 2.9, "l": "Find", "ls": "edit every style", "r": "your niche", "fs": 88, "rx": 1380}, {"k": "card", "t": 53.95, "d": 5.65, "words": [["frame by frame,", 54.7, "pr-dark", 455, 471, "r"], ["cut by cut", 56.0, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [930, 820, 57.0, 190]}, {"k": "neon", "t": 62.0, "d": 4.9, "x": 1480, "y": 250, "w": 250, "h": 350, "label": "DETAILS"}, {"k": "chat", "t": 70.9, "d": 4.7, "x": 150, "y": 330, "w": 470, "title": "What is missing?", "icon": "search", "items": [["Smoothness", 71.8], ["A graphic", 72.5], ["Text animation", 73.7]]}, {"k": "stage", "t": 93.85, "d": 3.33, "n": "2", "r": "Creativity & ideation"}, {"k": "card", "t": 97.4, "d": 4.1, "words": [["you create what you", 97.9, "pr-cw", 197, 529], ["consume.", 99.0, "pr-cw is--huge", 1730, 483, "r"]]}, {"k": "title", "t": 101.65, "d": 1.72, "l": "Taste", "r": "maxing", "times": [0, 0, 0.2, 0, 0]}, {"k": "rows", "t": 103.7, "d": 5.8, "side": "l", "x": 120, "y": 380, "items": [["Gameplay", 104.4, "play"], ["Tutorials", 105.2, "film"], ["Pro tricks", 107.0, "star"]]}, {"k": "neon", "t": 115.9, "d": 4.5, "x": 1490, "y": 260, "w": 260, "h": 340, "label": "CREATIVE EYE"}, {"k": "chat", "t": 123.6, "d": 5.6, "x": 150, "y": 330, "w": 470, "title": "Decode every edit", "icon": "eye", "items": [["Why this cut?", 124.0], ["Why this font?", 124.8], ["Why this sound?", 125.6]]}, {"k": "ring", "t": 137.1, "d": 1.91, "l1": "How to get", "l2": "practice footage", "t1": 137.3, "t2": 137.55}, {"k": "card", "t": 139.15, "d": 3.25, "words": [["Free footage", 139.6, "pr-dark", 455, 471, "r"], ["Description", 140.9, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [960, 820, 141.2, 190]}, {"k": "rows", "t": 146.3, "d": 9.2, "side": "r", "x": 1340, "y": 380, "stepx": 20, "items": [["Ask small creators", 147.0, "chat"], ["They get a free edit", 151.2, "check"], ["You get real practice", 153.0, "star"]]}, {"k": "title", "t": 156.2, "d": 3.6, "l": "Real", "r": "feedback", "fs": 96, "rx": 1400}, {"k": "card", "t": 160.85, "d": 4.35, "words": [["Podcast clip", 161.3, "pr-dark", 455, 471, "r"], ["Your style", 163.6, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [900, 820, 164.0, 190]}, {"k": "rows", "t": 166.0, "d": 4.95, "side": "r", "x": 1370, "y": 360, "items": [["Talking-head cuts", 166.4, "scissors"], ["B-roll", 167.6, "film"], ["Captions", 168.4, "text"]]}, {"k": "chat", "t": 188.7, "d": 5.2, "x": 150, "y": 330, "w": 440, "title": "Typography help", "icon": "text", "items": [["Your brain", 189.9], ["AI", 190.7], ["This video", 191.6]]}, {"k": "neon", "t": 194.3, "d": 5.2, "x": 1490, "y": 250, "w": 260, "h": 350, "label": "BEST VIDEO", "st": 195.2}, {"k": "rows", "t": 202.75, "d": 5.2, "side": "l", "x": 120, "y": 380, "items": [["Raw footage", 203.0, "film"], ["B-roll", 203.8, "layers"], ["Final exports", 204.5, "check"]]}, {"k": "stage", "t": 217.94, "d": 1.99, "n": "3", "r": "Be fast as F**k"}, {"k": "tri", "t": 221.93, "d": 3.92, "items": [["Working speed", 222.25], ["Creativity", 223.45], ["Efficiency", 224.45]], "focus": 2, "ft": 224.9}, {"k": "tri", "t": 227.56, "d": 2.63, "items": [["Working speed", 227.6], ["Creativity", 227.6], ["Efficiency", 227.6]], "center": "Keep all three in balance", "ct": 227.9}, {"k": "card", "t": 232.6, "d": 3.24, "words": [["Big projects", 233.0, "pr-dark", 455, 471, "r"], ["need speed", 233.9, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [940, 820, 234.6, 190]}, {"k": "profile", "t": 237.25, "d": 6.6, "x": 6, "y": 8, "w": 690, "h": 256, "init": "VS", "name": "Vivek Singh Rajawat", "sub": "@veevek_singh · 10,627 followers"}, {"k": "title", "t": 248.4, "d": 2.1, "l": "Cut", "ls": "the longest step", "r": "& align", "fs": 96, "rx": 1420}, {"k": "card", "t": 257.4, "d": 2.75, "words": [["Audio", 257.7, "pr-dark", 455, 471, "r"], ["waveform", 258.2, "pr-dark", 1478, 471]], "wave": [394, 790, 1046, 96]}, {"k": "rows", "t": 263.9, "d": 10.6, "side": "r", "x": 1300, "y": 360, "stepx": 14, "items": [["Skip listening to every take", 264.4, "eye"], ["Match similar waveforms", 266.5, "search"], ["Check the last two takes", 269.7, "check"]]}, {"k": "ring", "t": 279.11, "d": 2.29, "l1": "Embrace the flow", "t1": 279.3}, {"k": "chat", "t": 281.55, "d": 8.8, "x": 150, "y": 300, "w": 470, "title": "Stay in the flow", "icon": "bolt", "items": [["Don't overthink", 281.9], ["Don't stop to doubt", 282.2], ["No idea? Grab a reference", 283.2], ["Keep editing", 284.6]]}, {"k": "title", "t": 291.75, "d": 1.42, "l": "Keyboard", "r": "shortcuts", "fs": 84, "rx": 1400, "times": [0, 0, 0.15, 0, 0]}, {"k": "card", "t": 297.1, "d": 6.1, "words": [["Nesting a clip", 297.7, "pr-dark", 1050, 250]], "rows": [["3 clicks", 298.0, "mouse"], ["+ 1 scroll", 298.8, "mouse"], ["Every single time", 300.2, "repeat"]], "rx": 1050, "ry": 340}, {"k": "ring", "t": 304.05, "d": 1.1, "l1": "Map it to one shortcut", "t1": 304.1}, {"k": "card", "t": 305.35, "d": 4.2, "words": [["Premiere Pro", 305.8, "pr-dark", 455, 471, "r"], ["Shortcuts", 306.4, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [980, 820, 307.0, 190]}, {"k": "stage", "t": 312.81, "d": 2.0, "n": "5", "r": "Workflow efficiency"}, {"k": "rows", "t": 315.0, "d": 6.6, "side": "l", "x": 120, "y": 360, "items": [["Edit a little", 315.4, "scissors"], ["Watch it again", 316.5, "eye"], ["Repeat", 317.6, "repeat"]]}, {"k": "card", "t": 322.95, "d": 3.4, "words": [["structure your workflow,", 323.3, "pr-cw", 197, 529], ["faster.", 324.6, "pr-cw is--huge", 1730, 483, "r"]]}, {"k": "plate", "t": 335.42, "d": 5.29, "cols": 5, "tw": 290, "th": 230, "items": [["<small>Step 1</small>Color", 335.6], ["<small>Step 2</small>Rough cut", 337.0], ["<small>Step 3</small>Music &amp;<br>J-cuts", 337.8], ["<small>Step 4</small>Text &amp;<br>graphics", 338.6], ["<small>Step 5</small>SFX &amp;<br>finish", 339.5]], "words": [["The workflow, in order", 335.7, 0, 230, "width:1920px;text-align:center;color:#1d1c21"]]}, {"k": "rows", "t": 351.9, "d": 6.6, "side": "r", "x": 1330, "y": 360, "stepx": 20, "items": [["One niche", 352.2, "target"], ["Many clients", 353.0, "person"], ["Same presets", 355.8, "repeat"]]}, {"k": "card", "t": 362.95, "d": 3.7, "words": [["Asset", 363.3, "pr-dark", 455, 471, "r"], ["timeline", 363.8, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [960, 820, 365.4, 190]}, {"k": "rows", "t": 366.85, "d": 6.9, "side": "l", "x": 120, "y": 380, "items": [["Sound effects", 368.2, "music"], ["Motion", 369.4, "play"], ["Drag &amp; drop", 371.2, "mouse"]]}, {"k": "neon", "t": 374.3, "d": 6.6, "x": 1500, "y": 240, "w": 260, "h": 360, "label": "IMPACT", "st": 375.0}, {"k": "title", "t": 382.25, "d": 3.9, "r": "Pro tip", "rx": 1480, "fs": 88, "rs": "for After Effects"}, {"k": "chat", "t": 386.6, "d": 3.9, "x": 1190, "y": 300, "w": 470, "light": 1, "title": "Heavy effects", "icon": "layers", "items": [["CC Glass", 387.0], ["Camera Lens Blur", 387.9], ["Turbulent Displace", 388.9]]}, {"k": "chat", "t": 390.6, "d": 7.45, "x": 1190, "y": 300, "w": 470, "light": 1, "title": "Lighter instead", "icon": "bolt", "items": [["Fast Box Blur", 391.4], ["Turbulent Noise", 392.5], ["A looping texture", 393.6]]}, {"k": "card", "t": 400.25, "d": 4.5, "words": [["CPU", 401.4, "pr-dark", 455, 471, "r"], ["GPU", 402.0, "pr-dark", 1478, 471]], "keys": [394, 790, 1046, 3], "cur": [960, 820, 403.2, 190]}, {"k": "title", "t": 413.95, "d": 1.65, "l": "Minutes", "ls": "become", "r": "hours", "times": [0, 0, 0.25, 0.12, 0]}, {"k": "rows", "t": 419.0, "d": 7.0, "side": "r", "x": 1330, "y": 380, "stepx": 20, "items": [["5 hours, then 10 days off", 419.2, "clock"], ["30–40 minutes every day", 422.9, "check"]]}, {"k": "neon", "t": 435.4, "d": 5.1, "x": 1490, "y": 250, "w": 260, "h": 350, "label": "OLD VIDEO"}, {"k": "title", "t": 463.9, "d": 2.9, "l": "Top 1%", "ls": "of editors"}, {"k": "end", "t": 479.77, "d": 23.19, "title": "Watch more videos"}];

  // ===== Practice-editing tutorial, glass & clay style, on a 1920x1080 stage =====
  // Components are built from the beat sheet (PRC_BEATS); the footage camera from PRC_CAMS; captions from PRC_CAPS.
  var PS = "'VE Inter',Inter,Arial,sans-serif";
  var PU = '#8b6cf0', PUD = '#5d34e6', PUL = '#c9b9fa', INK = '#1d1c21';
  var PI = {
    person: '<circle cx="50" cy="36" r="15" fill="#fff"/><path d="M24 78c3-16 13-24 26-24s23 8 26 24z" fill="#fff"/>',
    star: '<path d="M50 18l9.5 19.5 21.5 3-15.5 15 3.7 21.4L50 66.8 30.8 76.9l3.7-21.4L19 40.5l21.5-3z" fill="#fff"/>',
    target: '<circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-width="7"/><circle cx="50" cy="50" r="10" fill="#fff"/>',
    film: '<rect x="20" y="26" width="60" height="48" rx="7" fill="none" stroke="#fff" stroke-width="7"/><path d="M44 40v20l16-10z" fill="#fff"/>',
    scissors: '<circle cx="32" cy="68" r="10" fill="none" stroke="#fff" stroke-width="6"/><circle cx="32" cy="32" r="10" fill="none" stroke="#fff" stroke-width="6"/><path d="M40 38l38 30M40 62l38-30" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    palette: '<path d="M50 20a30 30 0 1 0 0 60c6 0 7-6 4-10s0-9 6-9h8c7 0 12-5 12-12 0-16-14-29-30-29z" fill="#fff"/><circle cx="36" cy="44" r="5" fill="#8b6cf0"/><circle cx="50" cy="34" r="5" fill="#8b6cf0"/><circle cx="64" cy="42" r="5" fill="#8b6cf0"/>',
    music: '<path d="M40 70V30l34-8v40" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><circle cx="32" cy="70" r="9" fill="#fff"/><circle cx="66" cy="62" r="9" fill="#fff"/>',
    text: '<path d="M26 28h48M50 28v46" stroke="#fff" stroke-width="9" stroke-linecap="round"/>',
    bolt: '<path d="M56 16L28 56h20l-6 28 30-42H52z" fill="#fff"/>',
    bulb: '<path d="M50 18a22 22 0 0 0-13 40v8h26v-8a22 22 0 0 0-13-40z" fill="#fff"/><rect x="39" y="72" width="22" height="7" rx="3" fill="#fff"/>',
    clock: '<circle cx="50" cy="50" r="28" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 34v18l12 8" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>',
    repeat: '<path d="M28 44a22 22 0 0 1 38-12M72 56a22 22 0 0 1-38 12" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M68 20v14H54M32 80V66h14" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M14 50s14-22 36-22 36 22 36 22-14 22-36 22-36-22-36-22z" fill="none" stroke="#fff" stroke-width="7"/><circle cx="50" cy="50" r="9" fill="#fff"/>',
    check: '<path d="M26 52l16 16 32-34" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    layers: '<path d="M50 20l32 16-32 16-32-16z" fill="#fff"/><path d="M18 52l32 16 32-16M18 66l32 16 32-16" stroke="#fff" stroke-width="6" fill="none" stroke-linejoin="round"/>',
    mouse: '<rect x="30" y="18" width="40" height="64" rx="20" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 30v12" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
    keyboard: '<rect x="14" y="30" width="72" height="42" rx="8" fill="none" stroke="#fff" stroke-width="6"/><path d="M26 44h6M40 44h6M54 44h6M68 44h6M32 58h36" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    chat: '<path d="M20 26h60v38H44l-14 12V64H20z" fill="#fff"/>',
    play: '<path d="M38 28v44l36-22z" fill="#fff"/>',
    search: '<circle cx="44" cy="44" r="20" fill="none" stroke="#fff" stroke-width="7"/><path d="M60 60l16 16" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
    brush: '<path d="M70 18L42 52l8 8 34-28z" fill="#fff"/><path d="M38 56c-10 0-16 8-16 22 10 0 22-4 24-14z" fill="#fff"/>'
  };
  function pIcon(n, sz) {
    return '<svg viewBox="0 0 100 100" width="' + sz + '" height="' + sz + '" style="overflow:visible;filter:drop-shadow(0 10px 14px rgba(70,30,180,.3))"><rect x="6" y="13" width="88" height="85" rx="22" fill="#5b35d6"/>'
      + '<rect x="6" y="4" width="88" height="86" rx="22" fill="url(#prc-ig)"/>' + (PI[n] || PI.star) + '</svg>';
  }
  function pCursor(w) {
    return '<svg class="pr-cur" width="' + w + '" height="' + w + '" viewBox="0 0 120 120" style="overflow:visible">'
      + '<path d="M14 10 112 48Q118 51 112 54L66 66 54 112Q51 118 48 112L10 14Q8 8 14 10Z" transform="translate(5 8)" fill="#3d1aa8" opacity=".9"/>'
      + '<path d="M14 10 112 48Q118 51 112 54L66 66 54 112Q51 118 48 112L10 14Q8 8 14 10Z" fill="url(#prc-cg)"/>'
      + '<path d="M16 15 104 49" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
  }
  var PDEFS = '<svg width="0" height="0" style="position:absolute"><defs>'
    + '<linearGradient id="prc-ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a4ff"/><stop offset="1" stop-color="#8462f0"/></linearGradient>'
    + '<linearGradient id="prc-cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a88cff"/><stop offset=".55" stop-color="#7448f5"/><stop offset="1" stop-color="#5a2fe0"/></linearGradient></defs></svg>';
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function blurIn(tl, el, at, d, from) {
    if (!el) return;
    tl.fromTo(el, Object.assign({ autoAlpha: 0, filter: 'blur(16px)', scale: 1.05 }, from || {}), { autoAlpha: 1, filter: 'blur(0px)', scale: 1, x: 0, y: 0, duration: d || 0.34, ease: 'power3.out' }, at);
  }
  function blurOut(tl, el, at, d) { if (el) tl.to(el, { autoAlpha: 0, filter: 'blur(14px)', duration: d || 0.22, ease: 'power2.in' }, at); }
  function keys(x0, y0, w, rows, seed) {
    var h = '', cols = ['#ddd4fc', '#c4b3fa', '#9d80f6'], r, x, k = seed || 3;
    for (r = 0; r < rows; r++) {
      x = x0 + (r % 2 ? 18 : 0);
      while (x < x0 + w - 40) { k = (k * 37 + 11) % 97; var ww = 40 + (k % 5) * 34; if (x + ww > x0 + w) ww = x0 + w - x; h += '<div class="pr-key" style="left:' + x + 'px;top:' + (y0 + r * 52) + 'px;width:' + ww + 'px;background:' + cols[k % 3] + '"></div>'; x += ww + 12; }
    }
    return h;
  }

  var PCSS = [
    // landscape player for this edit only
    '[data-reel="prc"] .ve-screen{aspect-ratio:16/9;border-radius:18px}',
    '[data-reel="prc"] .ve-player{max-width:1180px;--ve-red:#8b6cf0}',
    '[data-reel="prc"] .ve-time{min-width:7.5em}',
    '[data-reel="prc"] .ve-stage{width:1920px;height:1080px}',
    '[data-reel="prc"] .ve-wrap video{width:1920px;height:1080px}',
    '.ve-stage.is--raw #ve-aroll{clip-path:none!important}',
    '.ve-stage.is--raw .pr-ring{display:none!important}',
    '.pr-ring{position:absolute;box-sizing:border-box;border:0 solid #fbfbfd;z-index:2;pointer-events:none;visibility:hidden}',
    '.pr-full{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden}',
    '.pr-canvas{background:radial-gradient(120% 90% at 28% 18%,#f2f1f5 0%,#e7e6eb 55%,#dcdbe1 100%)}',
    '.pr-rays{position:absolute;inset:-300px;background:linear-gradient(118deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.6) 29%,rgba(255,255,255,0) 37%,rgba(255,255,255,0) 50%,rgba(255,255,255,.42) 56%,rgba(255,255,255,0) 63%)}',
    '.pr-shadow{position:absolute;border-radius:26px;box-shadow:0 46px 90px -14px rgba(40,30,80,.34),0 14px 30px rgba(40,30,80,.12)}',
    '.pr-floor{position:absolute;left:-60px;right:-60px;bottom:-30px;height:200px;background:repeating-linear-gradient(90deg,#e9e8ed 0 150px,#cfced6 150px 156px);transform:perspective(500px) rotateX(62deg);transform-origin:50% 100%;filter:blur(3px);opacity:.85;-webkit-mask-image:linear-gradient(0deg,#000 40%,transparent);mask-image:linear-gradient(0deg,#000 40%,transparent)}',
    // type
    '.pr-big{position:absolute;font:700 104px/1 ' + PS + ';letter-spacing:-0.045em;color:#fff;white-space:nowrap;text-shadow:0 6px 40px rgba(0,0,0,.22)}',
    '.pr-amp{position:absolute;font:400 70px/1 ' + PS + ';color:#fff;white-space:nowrap;text-shadow:0 6px 30px rgba(0,0,0,.2)}',
    '.pr-thin{position:absolute;font:300 39px/1.15 ' + PS + ';letter-spacing:-0.02em;color:#fff;white-space:nowrap;text-shadow:0 3px 18px rgba(0,0,0,.3)}',
    '.pr-cw{position:absolute;font:400 50px/1 ' + PS + ';letter-spacing:-0.03em;color:#fff;white-space:nowrap;text-shadow:0 4px 26px rgba(0,0,0,.28)}',
    '.pr-cw.is--huge{font-size:134px;letter-spacing:-0.045em}',
    '.pr-dark{position:absolute;font:400 51px/1 ' + PS + ';letter-spacing:-0.03em;color:' + INK + ';white-space:nowrap}',
    '.pr-pt{position:absolute;font:400 51px/1.1 ' + PS + ';letter-spacing:-0.03em;color:' + PU + ';white-space:nowrap}',
    '.pr-pt b{font-weight:700}',
    '.pr-pt i{font-style:italic}',
    '.pr-bar{position:absolute;border-radius:6px;background:linear-gradient(180deg,#b29cfb,#7f5ef0)}',
    '.pr-key{position:absolute;height:40px;border-radius:7px;box-shadow:inset 0 -3px 0 rgba(60,30,160,.12)}',
    '.pr-curw{position:absolute;left:0;top:0;will-change:transform}',
    '.pr-cur{display:block;filter:drop-shadow(0 18px 22px rgba(60,20,160,.35))}',
    // glass
    '.pr-glass{position:absolute;background:linear-gradient(135deg,rgba(255,255,255,.34),rgba(255,255,255,.12));-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);border:1.5px solid rgba(255,255,255,.55);border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 20px 50px -20px rgba(0,0,0,.35);color:#fff;font-family:' + PS + '}',
    '.pr-glass.is--light{background:linear-gradient(135deg,rgba(255,255,255,.75),rgba(255,255,255,.45));color:' + INK + ';border-color:rgba(255,255,255,.9);box-shadow:inset 0 1px 0 #fff,0 26px 50px -22px rgba(40,30,80,.4)}',
    '.pr-row{position:absolute;display:flex;align-items:center;gap:20px;height:78px;padding:0 30px 0 12px;border-radius:16px;font:400 33px/1 ' + PS + ';letter-spacing:-0.02em;white-space:nowrap}',
    '.pr-row .pr-ic{flex:none;width:58px;height:58px;border-radius:50%;background:linear-gradient(160deg,#efe9ff,#c4b2fb);display:grid;place-items:center}',
    '.pr-slot{position:absolute;display:flex;flex-direction:column;align-items:center;width:230px}',
    '.pr-il{font:400 26px/1.2 ' + PS + ';letter-spacing:-0.02em;color:#fff;text-align:center;margin-top:12px;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.25)}',
    '.pr-ch{display:flex;align-items:center;gap:18px;padding:24px 26px 16px;font:400 37px/1.1 ' + PS + ';letter-spacing:-0.03em}',
    '.pr-av{flex:none;width:62px;height:62px;border-radius:50%;background:linear-gradient(160deg,#efe9ff,#c4b2fb);display:grid;place-items:center}',
    '.pr-glass.is--light .pr-bub{background:rgba(139,108,240,.12);border-color:rgba(139,108,240,.25)}',
    '.pr-bub{margin:0 26px 14px;padding:14px 20px;border-radius:12px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.3);font:400 26px/1.2 ' + PS + ';letter-spacing:-0.02em;display:inline-block;white-space:nowrap}',
    // neon frame + streaks
    '.pr-neon{position:absolute;border:7px solid #a58bff;border-radius:8px;box-shadow:0 0 22px rgba(150,110,255,.75),inset 0 0 18px rgba(150,110,255,.45)}',
    '.pr-neon b{position:absolute;left:-7px;right:-7px;top:-7px;height:32px;background:#a58bff;border-radius:6px 6px 0 0;font:700 15px/32px ' + PS + ';letter-spacing:.32em;color:#fff;text-align:center}',
    '.pr-streak{position:absolute;height:16px;border-radius:9px;background:linear-gradient(90deg,#cbb9ff,#a993ff);box-shadow:0 0 18px rgba(170,140,255,.9),0 0 4px #fff}',
    '.pr-orb{position:absolute;width:30px;height:30px;border-radius:50%;background:#fff;box-shadow:0 0 22px 6px rgba(255,255,255,.85)}',
    // clay
    '.pr-tile{position:absolute;border-radius:24px;background:linear-gradient(150deg,#f4f3f7 0%,#dedde3 100%);box-shadow:0 7px 0 #c9c8cf,16px 22px 26px rgba(50,40,80,.26)}',
    '.pr-tile i{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(150deg,#ab93fb 0%,#8a6af2 55%,#7656ea 100%);opacity:0}',
    '.pr-tile em{position:absolute;inset:0;border-radius:inherit;background:radial-gradient(60% 60% at 40% 35%,rgba(255,255,255,.75),rgba(255,255,255,0));opacity:0}',
    '.pr-tile.is--on i{opacity:1}',
    '.pr-tlab{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:700 40px/1.08 ' + PS + ';letter-spacing:-0.035em;color:#fff;padding:0 18px}',
    '.pr-tlab small{display:block;font:400 22px/1.2 ' + PS + ';letter-spacing:.02em;opacity:.85;margin-bottom:10px;text-transform:uppercase}',
    '.pr-plate{position:absolute;border-radius:28px;background:radial-gradient(70% 70% at 50% 50%,#f7f7fa,#d6d5dc);box-shadow:0 4px 0 #c3c2ca,0 40px 70px -20px rgba(40,30,80,.35)}',
    '.pr-cube{position:absolute;width:150px;height:150px;border-radius:26px;background:linear-gradient(150deg,#fafafc,#dcdbe2);box-shadow:0 8px 0 #c6c5cd,60px 26px 50px -8px rgba(40,30,70,.32)}',
    '.pr-puz{position:absolute;height:320px;border-radius:26px;display:flex;align-items:center;justify-content:center;font:700 66px/1 ' + PS + ';letter-spacing:-0.04em;white-space:nowrap}',
    '.pr-puz.is--w{background:linear-gradient(160deg,#ffffff,#e4e3e9);color:' + PU + ';box-shadow:0 6px 0 #cbcad1,0 30px 60px -20px rgba(40,30,80,.35);border-radius:26px 0 0 26px}',
    '.pr-puz.is--p{background:linear-gradient(160deg,#a78ef8,#7a58ec);color:#fff;box-shadow:0 6px 0 #5e3fd6,0 30px 60px -20px rgba(70,40,170,.45);border-radius:0 26px 26px 0}',
    '.pr-knob{position:absolute;width:92px;height:92px;border-radius:50%;background:linear-gradient(160deg,#b39cfb,#8a6af2);display:grid;place-items:center;font:700 44px/1 ' + PS + ';color:#fff;box-shadow:0 4px 0 #6a4ad6}',
    '.pr-line{position:absolute;height:6px;border-radius:3px;background:linear-gradient(90deg,#b7a2fb,#8b6cf0);transform-origin:0 50%}',
    '.pr-chip{position:absolute;padding:10px 20px;border-radius:10px;background:' + PU + ';color:#fff;font:700 24px/1 ' + PS + ';letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}',
    // captions: one short sentence, low and centred
    '.pr-cap{position:absolute;left:0;top:990px;width:1920px;text-align:center;font:400 45px/1.2 ' + PS + ';letter-spacing:-0.015em;color:#fff;-webkit-text-stroke:.5px #fff;white-space:nowrap;text-shadow:0 2px 12px rgba(0,0,0,.5),0 0 2px rgba(0,0,0,.25)}',
    '.pr-cap.is--ink{color:#2a2833;-webkit-text-stroke:.4px #2a2833;text-shadow:0 1px 0 rgba(255,255,255,.6)}'
  ].join('\n');

  // ---- components: each takes a beat b (absolute times in seconds) and returns {html, fn(Q, host), z}
  var COMP = {};
  // big white words in the left and right thirds of the shot ("Plug & Play")
  COMP.title = function (b) {
    var y = b.y || 444, h = '', fz = b.fs ? 'font-size:' + b.fs + 'px;' : '';
    if (b.l) h += '<div class="pr-big pr-a" style="' + fz + 'right:' + (1920 - (b.lx || 617)) + 'px;top:' + y + 'px">' + esc(b.l) + '</div>';
    if (b.amp) h += '<div class="pr-amp pr-b" style="left:' + ((b.ax || 1000) - 35) + 'px;top:' + (y + 26) + 'px">' + esc(b.amp) + '</div>';
    if (b.r) h += '<div class="pr-big pr-c" style="' + fz + 'left:' + (b.rx || 1471) + 'px;top:' + y + 'px">' + esc(b.r) + '</div>';
    var sy = y + (b.fs ? Math.round(b.fs * 1.27) : 132);
    if (b.ls) h += '<div class="pr-thin pr-d" style="right:' + (1920 - (b.lx || 617) + 4) + 'px;top:' + sy + 'px;text-align:right">' + b.ls + '</div>';
    if (b.rs) h += '<div class="pr-thin pr-e" style="left:' + ((b.rx || 1471) + 6) + 'px;top:' + sy + 'px">' + b.rs + '</div>';
    return { z: 5, html: h, fn: function (Q, tl, host) {
      var T = b.times || [0, 0.18, 0.34, 0.6, 0.8];
      ['.pr-a', '.pr-b', '.pr-c', '.pr-d', '.pr-e'].forEach(function (c, i) { blurIn(tl, Q(c), T[i], 0.32, { x: i === 2 ? 20 : (i === 0 ? -20 : 0) }); });
      if (b.d > 1.2) tl.to(host.children, { y: -10, duration: b.d - 0.6, ease: 'none' }, 0.3);
      blurOut(tl, host.children, b.d - 0.24);
    } };
  };
  // zoom-out to a card: words on the card (strip) or beside the frame with keys and a cursor (frame / right)
  COMP.card = function (b) {
    var h = '';
    (b.words || []).forEach(function (w, i) {
      // w = [text, time, cls, x, y]
      h += '<div class="' + (w[2] || 'pr-cw') + ' pr-w" data-t="' + w[1] + '" style="' + (w[5] === 'r' ? 'right:' + (1920 - w[3]) : 'left:' + w[3]) + 'px;top:' + w[4] + 'px' + (w[5] === 'r' ? ';text-align:right' : '') + '">' + w[0] + '</div>';
    });
    if (b.wave) {
      var wv = b.wave, n = wv[3] || 90, bw = wv[2] / n, k2 = 7, hh = '';
      for (var j = 0; j < n; j++) { k2 = (k2 * 53 + 29) % 101; var env = Math.sin(Math.PI * ((j % 30) / 30)), hgt = 14 + (0.3 + 0.7 * env) * (20 + (k2 % 60)) * 1.4; hh += '<div class="pr-bar" style="left:' + (wv[0] + j * bw).toFixed(1) + 'px;top:' + (wv[1] + 80 - hgt / 2).toFixed(1) + 'px;width:' + (bw * 0.62).toFixed(1) + 'px;height:' + hgt.toFixed(1) + 'px"></div>'; }
      h += '<div class="pr-wave">' + hh + '</div>';
    }
    if (b.keys) h += '<div class="pr-keys">' + keys(b.keys[0], b.keys[1], b.keys[2], b.keys[3] || 3, b.keys[4]) + '</div>';
    if (b.rows) h += b.rows.map(function (r, i) {
      return '<div class="pr-glass is--light pr-row pr-lr" data-t="' + r[1] + '" style="left:' + (b.rx || 150) + 'px;top:' + ((b.ry || 330) + i * 112) + 'px"><div class="pr-ic">' + '<svg viewBox="0 0 100 100" width="36" height="36">' + (PI[r[2] || 'check'] || '').replace(/#fff/g, '#7b58ee') + '</svg></div>' + r[0] + '</div>';
    }).join('');
    if (b.cur) h += '<div class="pr-curw">' + pCursor(b.cur[3] || 190) + '</div>';
    return { z: 10, html: PDEFS + h, fn: function (Q, tl, host) {
      host.querySelectorAll('.pr-w').forEach(function (el) { blurIn(tl, el, parseFloat(el.getAttribute('data-t')) - b.t, 0.32); });
      host.querySelectorAll('.pr-lr').forEach(function (el) { blurIn(tl, el, parseFloat(el.getAttribute('data-t')) - b.t, 0.4, { x: -40, scale: 0.96 }); });
      host.querySelectorAll('.pr-bar').forEach(function (k, i) {
        tl.fromTo(k, { scaleY: 0, autoAlpha: 0 }, { scaleY: 1, autoAlpha: 1, duration: 0.3, ease: 'back.out(2)' }, 0.3 + i * 0.012);
      });
      host.querySelectorAll('.pr-key').forEach(function (k, i, all) {
        tl.fromTo(k, { autoAlpha: 0, y: 10, scale: 0.8 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.18, ease: 'back.out(2)' }, 0.25 + ((i * 7) % all.length) * 0.025);
      });
      if (b.cur) {
        var cw = Q('.pr-curw'), c = b.cur; // [x, y, clickTime, size]
        tl.fromTo(cw, { x: -260, y: c[1] - 300, rotation: -30, scale: 1.4, autoAlpha: 0 }, { x: c[0], y: c[1], rotation: 0, scale: 1, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, 0.3);
        tl.to(cw, { x: c[0] - 30, y: c[1] - 40, duration: 0.5, ease: 'power2.inOut' }, 0.9);
        tl.to(cw, { scale: 0.82, duration: 0.07, ease: 'power2.out', yoyo: true, repeat: 1 }, c[2] - b.t);
      }
      if (b.out === 'push') tl.to(host.children, { scale: 1.6, autoAlpha: 0, filter: 'blur(10px)', transformOrigin: '960px 540px', duration: 0.24, ease: 'power3.in' }, b.d - 0.24);
      else blurOut(tl, host.children, b.d - 0.2, 0.2);
    } };
  };
  // full-screen light canvas with a puzzle pair: the stage number and the stage title
  COMP.stage = function (b) {
    var lw = 330, rw = b.rw || Math.max(560, Math.round(String(b.r).length * 37 + 150)), x0 = (1920 - lw - rw) / 2;
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div><div class="pr-floor"></div>'
      + '<div class="pr-pair" style="position:absolute;left:0;top:0;width:1920px;height:1080px">'
      + '<div class="pr-puz is--w pr-pl" style="left:' + x0 + 'px;top:300px;width:' + lw + 'px">' + esc(b.l || 'Stage') + '</div>'
      + '<div class="pr-puz is--p pr-pr" style="left:' + (x0 + lw) + 'px;top:300px;width:' + rw + 'px;padding-left:40px">' + esc(b.r) + '</div>'
      + '<div class="pr-knob pr-pk" style="left:' + (x0 + lw - 46) + 'px;top:414px">' + esc(b.n) + '</div></div>'
      + (b.sub ? '<div class="pr-pt pr-ps" style="left:0;width:1920px;text-align:center;top:690px;font-size:40px;color:#8a86a0">' + b.sub + '</div>' : '')
      + '<div class="pr-curw" style="z-index:3">' + pCursor(120) + '</div></div>';
    return { z: 14, html: PDEFS + h, fn: function (Q, tl) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }, 0);
      tl.fromTo(Q('.pr-pl'), { x: -220, rotation: -8, autoAlpha: 0 }, { x: 0, rotation: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, 0.05);
      tl.fromTo(Q('.pr-pr'), { x: 260, rotation: 6, autoAlpha: 0 }, { x: 0, rotation: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, 0.12);
      tl.fromTo(Q('.pr-pk'), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4, ease: 'back.out(2.2)' }, 0.5);
      tl.fromTo(Q('.pr-pair'), { y: 30 }, { y: -12, duration: b.d, ease: 'none' }, 0);
      blurIn(tl, Q('.pr-ps'), 0.7, 0.35);
      tl.fromTo(Q('.pr-curw'), { x: -200, y: 860, rotation: 10, autoAlpha: 1 }, { x: 2100, y: 560, rotation: -6, duration: Math.min(2.4, b.d), ease: 'power1.inOut' }, 0.1);
    } };
  };
  // three clay tiles in a triangle joined by lines
  COMP.tri = function (b) {
    var P = [[960, 250], [560, 690], [1360, 690]], h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div>';
    [[0, 1], [0, 2], [1, 2]].forEach(function (e, i) {
      var a = P[e[0]], c = P[e[1]], x1 = a[0], y1 = a[1], x2 = c[0], y2 = c[1];
      var len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      h += '<div class="pr-line pr-ln" style="left:' + x1 + 'px;top:' + y1 + 'px;width:' + len + 'px;transform:rotate(' + ang + 'deg)"></div>';
    });
    b.items.forEach(function (it, i) {
      h += '<div class="pr-tile pr-tt" data-i="' + i + '" style="left:' + (P[i][0] - 170) + 'px;top:' + (P[i][1] - 80) + 'px;width:340px;height:160px"><i></i><em></em><div class="pr-tlab" style="font-size:38px;color:' + INK + '">' + it[0] + '</div></div>';
    });
    if (b.center) h += '<div class="pr-pt pr-tc" style="left:0;width:1920px;text-align:center;top:850px">' + b.center + '</div>';
    h += '</div>';
    return { z: 14, html: h, fn: function (Q, tl, host) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }, 0);
      host.querySelectorAll('.pr-tt').forEach(function (t, i) {
        var it = b.items[i], at = it[1] - b.t;
        tl.fromTo(t, { autoAlpha: 0, y: 50, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.6)' }, Math.max(0.05, at));
        tl.to(t.querySelector('i'), { opacity: 1, duration: 0.25 }, Math.max(0.1, at + 0.1));
        tl.to(t.querySelector('.pr-tlab'), { color: '#ffffff', duration: 0.25 }, Math.max(0.1, at + 0.1));
        tl.fromTo(t.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.12, yoyo: true, repeat: 1 }, Math.max(0.1, at + 0.1));
      });
      host.querySelectorAll('.pr-ln').forEach(function (l, i) { tl.fromTo(l, { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: 'power2.inOut' }, b.lines != null ? b.lines - b.t + i * 0.12 : 0.15 + i * 0.12); });
      blurIn(tl, Q('.pr-tc'), (b.ct || b.t + 0.9) - b.t, 0.35);
      if (b.focus != null) {
        var f = host.querySelectorAll('.pr-tt')[b.focus];
        tl.to(f, { scale: 1.12, duration: 0.4, ease: 'back.out(2)' }, b.ft - b.t);
        host.querySelectorAll('.pr-tt').forEach(function (t, i) { if (i !== b.focus) tl.to(t, { opacity: 0.45, duration: 0.3 }, b.ft - b.t); });
      }
    } };
  };
  // a plate of clay tiles (2x2 or 1x4) that light up one by one, with words beside it
  COMP.plate = function (b) {
    var n = b.items.length, cols = b.cols || 2, rows = Math.ceil(n / cols), tw = b.tw || 300, th = b.th || 250, g = 26;
    var pw = cols * tw + (cols - 1) * g + 80, ph = rows * th + (rows - 1) * g + 80, px = (1920 - pw) / 2 + (b.dx || 0), py = (1080 - ph) / 2 + (b.dy || 0);
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div><div class="pr-plate pr-pp" style="left:' + px + 'px;top:' + py + 'px;width:' + pw + 'px;height:' + ph + 'px"></div>';
    b.items.forEach(function (it, i) {
      var c = i % cols, r = Math.floor(i / cols);
      h += '<div class="pr-tile pr-ti" style="left:' + (px + 40 + c * (tw + g)) + 'px;top:' + (py + 40 + r * (th + g)) + 'px;width:' + tw + 'px;height:' + th + 'px"><i></i><em></em><div class="pr-tlab" style="color:' + INK + '">' + it[0] + '</div></div>';
    });
    (b.words || []).forEach(function (w) { h += '<div class="pr-pt pr-pw" data-t="' + w[1] + '" style="left:' + w[2] + 'px;top:' + w[3] + 'px;' + (w[4] || '') + '">' + w[0] + '</div>'; });
    h += '</div>';
    return { z: 14, html: h, fn: function (Q, tl, host) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }, 0);
      tl.fromTo(Q('.pr-pp'), { scale: 0.9, autoAlpha: 0, rotationX: 30, transformPerspective: 1600 }, { scale: 1, autoAlpha: 1, rotationX: 0, duration: 0.6, ease: 'expo.out' }, 0.02);
      host.querySelectorAll('.pr-ti').forEach(function (t, i) {
        var at = b.items[i][1] - b.t;
        tl.fromTo(t, { autoAlpha: 0, y: -40, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, 0.12 + i * 0.06);
        tl.to(t.querySelector('i'), { opacity: 1, duration: 0.22 }, Math.max(0.2, at));
        tl.to(t.querySelector('.pr-tlab'), { color: '#ffffff', duration: 0.22 }, Math.max(0.2, at));
        tl.fromTo(t.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.12, yoyo: true, repeat: 1 }, Math.max(0.2, at));
        tl.fromTo(t, { y: 0 }, { y: 6, duration: 0.1, yoyo: true, repeat: 1 }, Math.max(0.2, at));
      });
      host.querySelectorAll('.pr-pw').forEach(function (w) { blurIn(tl, w, parseFloat(w.getAttribute('data-t')) - b.t, 0.32); });
    } };
  };
  // a ring of clay tiles round a line of text; a light sweep turns them purple
  COMP.ring = function (b) {
    var pos = [], cols = 10, rows = 5, tw = 150, g = 18, x0 = (1920 - (cols * tw + (cols - 1) * g)) / 2, y0 = (1080 - (rows * tw + (rows - 1) * g)) / 2;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      if (r === 0 || r === rows - 1 || c < 2 || c > cols - 3) pos.push([x0 + c * (tw + g), y0 + r * (tw + g)]);
    }
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div>' + pos.map(function (p) { return '<div class="pr-tile pr-rt" style="left:' + p[0] + 'px;top:' + p[1] + 'px;width:' + tw + 'px;height:' + tw + 'px"><i></i><em></em></div>'; }).join('')
      + '<div class="pr-pt pr-r1" style="left:0;width:1920px;text-align:center;top:' + (b.l2 ? 478 : 506) + 'px"><b>' + b.l1 + '</b></div>'
      + (b.l2 ? '<div class="pr-pt pr-r2" style="left:0;width:1920px;text-align:center;top:548px;color:#8a6cf0">' + b.l2 + '</div>' : '') + '</div>';
    return { z: 14, html: h, fn: function (Q, tl, host) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)', scale: 1.06 }, { filter: 'blur(0px)', scale: 1, duration: 0.45, ease: 'expo.out' }, 0);
      var tiles = host.querySelectorAll('.pr-rt');
      tiles.forEach(function (t, i) {
        var x = parseFloat(t.style.left);
        tl.fromTo(t, { autoAlpha: 0, y: 40, scale: 0.85 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, ((i * 11) % tiles.length) * 0.006);
        tl.to(t.querySelector('i'), { opacity: 1, duration: 0.2 }, 0.3 + x / 1920 * 0.5);
        tl.fromTo(t.querySelector('em'), { opacity: 0 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 1 }, 0.3 + x / 1920 * 0.5);
      });
      blurIn(tl, Q('.pr-r1'), (b.t1 || b.t + 0.3) - b.t, 0.32);
      blurIn(tl, Q('.pr-r2'), (b.t2 || b.t + 0.7) - b.t, 0.32);
    } };
  };
  // frosted glass rows beside the speaker ("Daily Updates")
  COMP.rows = function (b) {
    var x = b.x || 1340, y = b.y || 390, h = '<div class="pr-grp" style="position:absolute;left:0;top:0;width:1920px;height:1080px">';
    b.items.forEach(function (it, i) {
      h += '<div class="pr-glass is--light pr-row pr-gr" data-t="' + it[1] + '" style="left:' + (x + i * (b.stepx == null ? 28 : b.stepx)) + 'px;top:' + (y + i * 92) + 'px"><div class="pr-ic"><svg viewBox="0 0 100 100" width="38" height="38">' + (PI[it[2] || 'check'] || '').replace(/#fff/g, '#7b58ee') + '</svg></div>' + it[0] + '</div>';
    });
    h += '</div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      gsap.set(Q('.pr-grp'), { transformPerspective: 1500, rotationY: b.side === 'l' ? 16 : -16, transformOrigin: b.side === 'l' ? '0% 50%' : '100% 50%' });
      host.querySelectorAll('.pr-gr').forEach(function (r) {
        tl.fromTo(r, { autoAlpha: 0, x: b.side === 'l' ? -80 : 80, filter: 'blur(10px)' }, { autoAlpha: 1, x: 0, filter: 'blur(0px)', duration: 0.42, ease: 'expo.out' }, parseFloat(r.getAttribute('data-t')) - b.t);
      });
      tl.to(Q('.pr-grp'), { y: -14, duration: b.d, ease: 'none' }, 0);
      blurOut(tl, Q('.pr-grp'), b.d - 0.22);
    } };
  };
  // a tilted glass strip with icons dropped in by the cursor
  COMP.strip = function (b) {
    var x = b.x || 760, y = b.y || 380, n = b.items.length, w = 120 + n * 250;
    var h = PDEFS + '<div class="pr-gs" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + (w + 300) + 'px;height:300px"><div class="pr-glass' + (b.light ? ' is--light' : '') + '" style="position:absolute;inset:0;border-radius:22px 0 0 22px;border-right:0"></div>'
      + b.items.map(function (it, i) { return '<div class="pr-slot" style="left:' + (60 + i * 250) + 'px;top:40px">' + pIcon(it[2], 130) + '<div class="pr-il"' + (b.light ? ' style="color:#1d1c21;text-shadow:none"' : '') + '>' + it[0] + '</div></div>'; }).join('')
      + '</div><div class="pr-curw">' + pCursor(140) + '</div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      var gs = Q('.pr-gs'), cw = Q('.pr-curw');
      gsap.set(gs, { transformPerspective: 1600, rotationY: -22, rotationX: 5, transformOrigin: '0% 50%' });
      tl.fromTo(gs, { x: 900, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out' }, 0);
      var slots = host.querySelectorAll('.pr-slot');
      slots.forEach(function (s, i) {
        var at = Math.max(0.25, b.items[i][1] - b.t), svg = s.querySelector('svg'), lb = s.querySelector('.pr-il');
        tl.fromTo(svg, { autoAlpha: 0, y: -90, scale: 0.6 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)' }, at);
        tl.fromTo(lb, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25 }, at + 0.12);
        // cursor visits each slot (strip is tilted: x shrinks with distance)
        var cx = x + 110 + i * 205, cy = y + 150 + i * 6;
        tl.to(cw, { x: cx, y: cy, autoAlpha: 1, duration: i ? 0.36 : 0.45, ease: i ? 'power3.inOut' : 'expo.out' }, at - (i ? 0.34 : 0.4));
        tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, at + 0.1);
      });
      tl.set(cw, { x: -200, y: y + 400, autoAlpha: 0 }, 0);
      tl.to(cw, { x: 2100, y: y - 100, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, Math.max(0.6, b.items[n - 1][1] - b.t + 0.5));
      tl.to(gs, { x: -20, duration: b.d, ease: 'none' }, 0.55);
      blurOut(tl, gs, b.d - 0.24);
    } };
  };
  // glass chat card: a title and bubbles that pop in
  COMP.chat = function (b) {
    var h = '<div class="pr-glass' + (b.light ? ' is--light' : '') + ' pr-cc" style="left:' + (b.x || 150) + 'px;top:' + (b.y || 370) + 'px;width:' + (b.w || 400) + 'px;padding-bottom:12px">'
      + '<div class="pr-ch"><div class="pr-av"><svg viewBox="0 0 100 100" width="38" height="38">' + (PI[b.icon || 'chat'] || '').replace(/#fff/g, '#7b58ee') + '</svg></div>' + b.title + '</div>'
      + b.items.map(function (it) { return '<div><span class="pr-bub" data-t="' + it[1] + '">' + it[0] + '</span></div>'; }).join('') + '</div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      var cc = Q('.pr-cc');
      gsap.set(cc, { transformPerspective: 1300 });
      var L = (b.x || 150) < 960;
      tl.fromTo(cc, { autoAlpha: 0, x: L ? -140 : 140, rotationY: L ? 40 : -40 }, { autoAlpha: 1, x: 0, rotationY: L ? 14 : -14, duration: 0.5, ease: 'expo.out' }, 0);
      host.querySelectorAll('.pr-bub').forEach(function (u) {
        tl.fromTo(u, { autoAlpha: 0, y: 12, scale: 0.9, transformOrigin: '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.24, ease: 'back.out(2)' }, Math.max(0.2, parseFloat(u.getAttribute('data-t')) - b.t));
      });
      tl.to(cc, { y: -12, duration: b.d, ease: 'none' }, 0.5);
      blurOut(tl, cc, b.d - 0.22);
    } };
  };
  // a glowing outline frame floating in the room, light streaks rushing across at b.st
  COMP.neon = function (b) {
    var h = '<div class="pr-neon pr-nf" style="left:' + b.x + 'px;top:' + b.y + 'px;width:' + (b.w || 260) + 'px;height:' + (b.h || 360) + 'px"><b>' + esc(b.label || '') + '</b></div>';
    var nx0 = b.x - 330, ny0 = b.y + (b.h || 360);
    if (b.st) h += [[nx0, ny0 - 40, 300], [nx0 + 120, ny0 + 30, 240], [nx0 + 60, ny0 + 100, 200], [nx0 + 200, ny0 - 120, 180]].map(function (s) { return '<div class="pr-streak" style="left:' + s[0] + 'px;top:' + s[1] + 'px;width:' + s[2] + 'px;transform:rotate(-14deg)"></div>'; }).join('') + '<div class="pr-orb" style="left:' + (b.x + (b.w || 260) / 2 - 15) + 'px;top:' + (b.y + (b.h || 360) / 2 - 15) + 'px"></div>';
    return { z: 9, html: h, fn: function (Q, tl, host) {
      var n = Q('.pr-nf');
      gsap.set(n, { transformPerspective: 900, rotationY: b.x > 960 ? -28 : 28, rotation: b.x > 960 ? 4 : -4 });
      tl.fromTo(n, { autoAlpha: 0, scale: 0.6, filter: 'blur(10px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.42, ease: 'expo.out' }, 0);
      tl.to(n, { y: -18, rotationY: b.x > 960 ? -18 : 18, duration: b.d, ease: 'sine.inOut' }, 0.2);
      if (b.st) {
        host.querySelectorAll('.pr-streak').forEach(function (s, i) {
          tl.fromTo(s, { autoAlpha: 0, x: -260, scaleX: 0.3, transformOrigin: '100% 50%' }, { autoAlpha: 1, x: 60, scaleX: 1, duration: 0.55, ease: 'expo.out' }, b.st - b.t + i * 0.07);
          tl.to(s, { autoAlpha: 0, x: 220, scaleX: 0.4, duration: 0.3 }, b.st - b.t + 0.7 + i * 0.05);
        });
        tl.fromTo(Q('.pr-orb'), { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 1, scale: 1.4, duration: 0.35, ease: 'expo.out' }, b.st - b.t + 0.45);
        tl.to(Q('.pr-orb'), { autoAlpha: 0, scale: 3, duration: 0.4, ease: 'power2.out' }, b.st - b.t + 0.8);
      }
      blurOut(tl, host.children, b.d - 0.22);
    } };
  };
  // paper cards floating in the room (they ride the camera, see PRC_RIDE)
  COMP.paper = function (b) {
    var h = (b.cards || []).map(function (c) {
      // c = [x, y, w, h, rotY, rot, inner html]
      return '<div class="pr-paper" data-r="' + c[4] + ',' + c[5] + '" style="left:' + c[0] + 'px;top:' + c[1] + 'px;width:' + c[2] + 'px;height:' + c[3] + 'px">' + c[6] + '</div>';
    }).join('');
    return { z: 9, ride: true, html: h, fn: function (Q, tl, host) {
      host.querySelectorAll('.pr-paper').forEach(function (el, i) {
        var r = el.getAttribute('data-r').split(',').map(Number), left = parseFloat(el.style.left) < 960;
        gsap.set(el, { transformPerspective: 1300, rotationY: r[0], rotation: r[1] });
        tl.fromTo(el, { autoAlpha: 0, x: left ? -420 : 420, y: 240, rotation: r[1] + (left ? -38 : 38), rotationY: r[0] * 3, rotationX: 40, scale: 0.55 },
          { autoAlpha: 1, x: 0, y: 0, rotation: r[1], rotationY: r[0], rotationX: 0, scale: 1, duration: 0.7, ease: 'expo.out' }, 0.02 + ((i * 3) % 6) * 0.05);
        tl.to(el, { y: (i % 2 ? 8 : -8), rotationX: (i % 2 ? 4 : -4), duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor((b.d - 1.2) / 1.1)) }, 0.75);
      });
      blurOut(tl, host.children, b.d - 0.24, 0.24);
    } };
  };
  // glass profile card (a credit)
  COMP.profile = function (b) {
    var h = '<div class="pr-pf" style="position:absolute;left:' + (b.x || 90) + 'px;top:' + (b.y || 80) + 'px;width:' + (b.w || 640) + 'px;height:' + (b.h || 220) + 'px;box-sizing:border-box;padding:0 34px;display:flex;align-items:center;gap:26px;border-radius:26px;background:linear-gradient(150deg,#ffffff,#ebe9f2);box-shadow:0 7px 0 #d3d1db,0 30px 60px -20px rgba(30,20,60,.45);color:' + INK + ';font-family:' + PS + '">'
      + '<div class="pr-av" style="width:104px;height:104px;font:700 38px/1 ' + PS + ';color:#6a48ea">' + esc(b.init) + '</div>'
      + '<div style="flex:1;min-width:0"><div style="font:700 31px/1.15 ' + PS + ';letter-spacing:-0.03em;white-space:nowrap">' + esc(b.name) + '</div><div style="font:400 20px/1.6 ' + PS + ';color:#6d6a7a;white-space:nowrap">' + esc(b.sub || '') + '</div></div>'
      + '<div class="pr-fl" style="flex:none;padding:13px 18px;border-radius:12px;background:' + PU + ';color:#fff;font:700 20px/1 ' + PS + ';letter-spacing:.01em">Follow</div></div>' + PDEFS + '<div class="pr-curw">' + pCursor(110) + '</div>';
    return { z: 9, html: h, fn: function (Q, tl) {
      var pf = Q('.pr-pf'), cw = Q('.pr-curw');
      tl.fromTo(pf, { autoAlpha: 0, x: -120, scale: 0.9, filter: 'blur(12px)' }, { autoAlpha: 1, x: 0, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, 0);
      tl.fromTo(cw, { x: 260, y: 760, autoAlpha: 0 }, { x: (b.x || 90) + (b.w || 640) - 110, y: (b.y || 80) + (b.h || 220) / 2 - 10, autoAlpha: 1, duration: 0.6, ease: 'expo.out' }, 0.6);
      tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, 1.25);
      tl.to(Q('.pr-fl'), { background: '#ffffff', color: PU, duration: 0.15 }, 1.3);
      tl.to(Q('.pr-fl'), { textContent: 'Following', duration: 0 }, 1.3);
      tl.to(cw, { x: 2000, y: 300, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 1.7);
    } };
  };
  // end screen: two glass slots for end-screen videos on the light canvas
  COMP.end = function (b) {
    var h = '<div class="pr-full pr-canvas"><div class="pr-rays"></div><div class="pr-floor"></div>'
      + '<div class="pr-dark pr-et" style="left:0;width:1920px;text-align:center;top:150px;font-size:66px">' + esc(b.title) + '</div>'
      + [[300, 300], [1000, 300]].map(function (p, i) { return '<div class="pr-glass is--light pr-es" style="left:' + p[0] + 'px;top:' + p[1] + 'px;width:620px;height:349px;border-radius:22px;display:grid;place-items:center"><div style="width:92px;height:92px;border-radius:50%;background:' + PU + ';display:grid;place-items:center;box-shadow:0 10px 26px rgba(90,50,220,.35)"><svg viewBox="0 0 100 100" width="44" height="44">' + PI.play + '</svg></div></div>'; }).join('')
      + '<div style="position:absolute;left:0;top:730px;width:1920px;text-align:center"><div class="pr-chip pr-sub" style="position:relative;display:inline-block;font-size:30px;padding:22px 46px;border-radius:16px;box-shadow:0 14px 30px rgba(90,50,220,.3)">Subscribe</div></div>' + PDEFS + '<div class="pr-curw">' + pCursor(130) + '</div></div>';
    return { z: 14, html: h, fn: function (Q, tl, host) {
      tl.fromTo(Q('.pr-full'), { filter: 'blur(20px)' }, { filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' }, 0);
      blurIn(tl, Q('.pr-et'), 0.2, 0.4);
      host.querySelectorAll('.pr-es').forEach(function (e, i) { tl.fromTo(e, { autoAlpha: 0, y: 60, rotationX: 30, transformPerspective: 1400 }, { autoAlpha: 1, y: 0, rotationX: 0, duration: 0.6, ease: 'expo.out' }, 0.35 + i * 0.12); });
      tl.fromTo(Q('.pr-sub'), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, 0.8);
      var cw = Q('.pr-curw');
      tl.fromTo(cw, { x: 1500, y: 1100, autoAlpha: 0 }, { x: 1010, y: 770, autoAlpha: 1, duration: 0.7, ease: 'expo.out' }, 1.2);
      tl.to(cw, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 }, 2.0);
      tl.to(Q('.pr-sub'), { background: '#ffffff', color: PU, duration: 0.15 }, 2.05);
      tl.to(Q('.pr-sub'), { textContent: 'Subscribed', duration: 0 }, 2.05);
      tl.to(cw, { x: 2100, y: 900, autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, 2.6);
      host.querySelectorAll('.pr-es').forEach(function (e, i) { tl.to(e, { y: i ? 10 : -10, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor((b.d - 1.2) / 2.4) - 1) }, 1.0); });
    } };
  };

  // ---- the canvas behind everything (seen when the footage shrinks into a card) with a shadow under each card
  var CARD_GEOM = {
    strip: { crop: [0, 40, 1920, 620], X: 150, Y: 281, W: 1624, R: 18, B: 12 },
    frame: { crop: [119, 0, 1682, 1080], X: 495, Y: 143, W: 930, R: 15, B: 15 },
    right: { crop: [352, 0, 1215, 1080], X: 900, Y: 140, W: 900, R: 22, B: 14 },
    left: { crop: [352, 0, 1215, 1080], X: 120, Y: 140, W: 900, R: 22, B: 14 },
    center: { crop: [0, 0, 1920, 1080], X: 230, Y: 129, W: 1460, R: 22, B: 12 }
  };
  function geom(c) {
    var g = Object.assign({}, CARD_GEOM[c.g] || CARD_GEOM.center); if (c.crop) g.crop = c.crop;
    ['X', 'Y', 'W', 'R', 'B'].forEach(function (k) { if (c[k] != null) g[k] = c[k]; });
    var k = g.crop, s = g.W / k[2];
    return { crop: k, s: s, x: g.X - k[0] * s, y: g.Y - k[1] * s, clip: 'inset(' + k[1] + 'px ' + (1920 - k[0] - k[2]) + 'px ' + (1080 - k[1] - k[3]) + 'px ' + k[0] + 'px round ' + (g.R / s).toFixed(2) + 'px)',
      ring: { left: k[0], top: k[1], width: k[2], height: k[3], borderWidth: g.B / s, borderRadius: g.R / s }, rect: [g.X, g.Y, g.W, k[3] * s], R: g.R };
  }
  var canvasHtml = '<div class="pr-full pr-canvas"><div class="pr-rays"></div>'
    + PRC_CAMS.filter(function (c) { return c.m === 'card'; }).map(function (c) {
      var r = geom(c).rect;
      return '<div class="pr-shadow" data-start="' + (c.t + 0.25).toFixed(2) + '" data-duration="' + (c.d - 0.4).toFixed(2) + '" style="left:' + (r[0] + 8) + 'px;top:' + (r[1] + 10) + 'px;width:' + (r[2] - 16) + 'px;height:' + (r[3] - 14) + 'px"></div>';
    }).join('') + '</div>';

  // ---- assemble the scenes
  var PRC_SCENES = [{ id: 'canvas', group: 'card', label: 'Zoom-outs into framed cards', start: 0, dur: DUR, z: 0, css: PCSS, html: canvasHtml,
    fn: function (Q) { var tl = gsap.timeline(); tl.fromTo(Q('.pr-rays'), { x: -200 }, { x: 200, duration: DUR, ease: 'none' }, 0); return tl; } }];
  var GROUP_LABEL = { title: 'Big titles over the footage', card: 'Zoom-outs into framed cards', stage: 'Stage title cards', tri: 'Triangle of clay tiles', plate: 'Clay tile plates', ring: 'Rings of clay tiles',
    rows: 'Glass rows', strip: 'Glass strips with icons', chat: 'Glass chat cards', neon: 'Neon frames and light streaks', paper: 'Paper cards in the room', profile: 'Glass profile card', end: 'End screen' };
  var PRC_RIDE = [];
  PRC_BEATS.forEach(function (b, i) {
    var c = COMP[b.k](b), id = b.k + i;
    if (c.ride) PRC_RIDE.push('#ve-h-' + id);
    PRC_SCENES.push({ id: id, group: b.k, label: GROUP_LABEL[b.k], start: b.t, dur: b.d, z: c.z, css: '', html: c.html,
      fn: function (Q, host) { var tl = gsap.timeline(); c.fn(Q, tl, host); return tl; } });
  });
  PRC_SCENES.push({ id: 'cap', label: 'Captions', cap: true, start: 0, dur: DUR, z: 20, css: '',
    html: PRC_CAPS.map(function (c) { return '<div class="pr-cap' + (c[3] ? ' is--ink' : '') + '" data-start="' + c[0] + '" data-duration="' + (c[1] - c[0]).toFixed(2) + '">' + esc(c[2]) + '</div>'; }).join(''),
    fn: function () { return gsap.timeline(); } });

  var SCENES = PRC_SCENES;
  var SFX = [{"src": "whoosh-short.mp3", "at": -0.04, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 4.15, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 8.0, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 8.73, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 8.97, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 9.57, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 10.17, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 11.32, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 15.91, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 20.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 21.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 25.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 26.12, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 26.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 34.2, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-cinematic.mp3", "at": 40.34, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 40.87, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 49.66, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 53.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 59.3, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 61.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 70.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 71.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 72.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 73.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-cinematic.mp3", "at": 93.77, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 94.3, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 97.35, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 101.2, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 101.61, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 103.68, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 104.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 105.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 107.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 115.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 123.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 124.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 124.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 125.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 137.02, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 139.1, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 142.1, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 146.28, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 147.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 151.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 153.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 156.16, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 160.8, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 164.9, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 165.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 166.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 167.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 168.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 188.68, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 189.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 190.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 191.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 194.28, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 195.15, "vol": 0.12, "dur": 0.8, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 202.73, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 203.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 203.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 204.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-cinematic.mp3", "at": 217.86, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 218.39, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 221.85, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 222.27, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 223.47, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 224.47, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 227.48, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 227.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 227.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 227.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 232.55, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 235.54, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 237.23, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 238.5, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 248.36, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 257.35, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 259.85, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 263.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 264.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 266.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 269.72, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 279.03, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 281.53, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 281.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 282.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 283.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 284.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 291.71, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 297.05, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 302.9, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 303.97, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "whoosh-short.mp3", "at": 305.3, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 309.25, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-cinematic.mp3", "at": 312.73, "vol": 0.16, "dur": 1.2, "fade": 0.4}, {"src": "impact-bass-1.mp3", "at": 313.26, "vol": 0.12, "dur": 1.2, "fade": 0.6}, {"src": "whoosh-short.mp3", "at": 314.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 315.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 316.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 317.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 322.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 326.05, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 335.34, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 335.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 337.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 337.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 338.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 339.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 351.88, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 352.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 353.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 355.82, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 362.9, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 366.35, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 366.83, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 368.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 369.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 371.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 374.28, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 374.95, "vol": 0.12, "dur": 0.8, "fade": 0.3}, {"src": "whoosh-short.mp3", "at": 382.21, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 386.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 387.02, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 387.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 388.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 390.58, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 391.42, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 392.52, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 393.62, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 400.2, "vol": 0.16, "dur": null, "fade": 0}, {"src": "whoosh.mp3", "at": 404.45, "vol": 0.12, "dur": 0.6, "fade": 0.25}, {"src": "whoosh-short.mp3", "at": 413.91, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 418.98, "vol": 0.09, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 419.22, "vol": 0.08, "dur": null, "fade": 0}, {"src": "pop.mp3", "at": 422.92, "vol": 0.08, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 435.38, "vol": 0.09, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 463.86, "vol": 0.1, "dur": null, "fade": 0}, {"src": "whoosh-short.mp3", "at": 479.69, "vol": 0.14, "dur": 1.2, "fade": 0.4}, {"src": "pop.mp3", "at": 481.77, "vol": 0.1, "dur": null, "fade": 0}];
  var CUTS = [];
  
  var FONT_CSS = '@font-face{font-family:"Bebas Neue";src:url(' + BASE + 'BebasNeue.woff2) format("woff2");font-weight:400;font-display:block}'
    + '@font-face{font-family:"VE Inter";src:url(' + BASE + 'Inter-400.woff2) format("woff2");font-weight:300 450;font-display:block}'
    + '@font-face{font-family:"VE Inter";src:url(' + BASE + 'Inter-700.woff2) format("woff2");font-weight:451 900;font-display:block}';
  var PLAYER_CSS = "\n.ve-host.is--off{display:none!important}\n.ve-host.is--cap [data-start]{transform:translateY(var(--ve-cap-y,0px)) scale(var(--ve-cap-s,1));transform-origin:50% 50%}\n.ve-stage.is--raw .ve-wrap{filter:none!important}\n.ve-tune{margin-top:1.4rem;color:#fff}\n.ve-tune__toggle{display:inline-flex;align-items:center;gap:.6em;font:inherit;font-size:15px;cursor:pointer;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:.75em 1.3em;transition:background .2s,border-color .2s}\n.ve-tune__toggle:hover,.ve-tune__toggle[aria-expanded=\"true\"]{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.55)}\n.ve-tune__body{margin-top:1rem;border:1px solid rgba(255,255,255,.16);border-radius:20px;padding:1.4rem;background:rgba(255,255,255,.03)}\n.ve-tune__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1.2rem 1.6rem}\n.ve-tune__grp{border:0;margin:0;padding:0;min-width:0;display:grid;gap:.85rem;align-content:start}\n.ve-tune__grp legend{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin-bottom:.6rem;padding:0}\n.ve-tune__row{display:grid;gap:.4rem;font-size:14px}\n.ve-tune__lab{display:flex;justify-content:space-between;gap:1em;opacity:.9}\n.ve-tune__lab output{font-variant-numeric:tabular-nums;opacity:.65}\n.ve-tune__row input[type=range]{width:100%;accent-color:var(--ve-red,#e3121b)}\n.ve-tune__check{display:flex;align-items:center;gap:.6em;font-size:14px;cursor:pointer}\n.ve-tune__check input{width:17px;height:17px;accent-color:var(--ve-red,#e3121b)}\n.ve-tune__sw{display:flex;gap:.45rem;margin-top:-.2rem}\n.ve-tune__sw button{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.35);cursor:pointer;padding:0}\n.ve-tune__sw button:hover{border-color:#fff}\n.ve-tune__foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.8rem;margin-top:1.4rem;padding-top:1.1rem;border-top:1px solid rgba(255,255,255,.12)}\n.ve-tune__note{font-size:13px;opacity:.55}\n.ve-tune__reset{font:inherit;font-size:14px;cursor:pointer;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:.6em 1.1em}\n.ve-tune__reset:hover{background:rgba(255,255,255,.1)}\n\n.ve-player{--ve-red:#e3121b;width:100%;max-width:420px;margin:0 auto;color:#fff}\n.ve-screen{position:relative;width:100%;aspect-ratio:9/16;border-radius:28px;overflow:hidden;background:#000;cursor:pointer;\n  box-shadow:0 0 0 1px rgba(255,255,255,.14),0 50px 120px -40px rgba(227,18,27,.55);isolation:isolate}\n.ve-stage{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0;overflow:hidden;background:#000}\n.ve-wrap{position:absolute;inset:0;transform-origin:50% 32%}\n.ve-wrap video{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover}\n.ve-vig{position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 40%,transparent 55%,rgba(0,0,0,.55) 100%);pointer-events:none}\n.ve-scan,#ve-cut-wrap{visibility:hidden}\n.ve-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.34) 0 3px,transparent 3px 9px)}\n.ve-host{position:absolute;inset:0;pointer-events:none}\n.ve-scene{position:absolute;inset:0}\n.ve-stage.is--raw .ve-fx{visibility:hidden!important}\n.ve-stage.is--raw #ve-aroll{filter:none!important}\n.ve-stage.is--raw .ve-wrap{transform:none!important}\n.ve-stage.is--raw .ve-vig{display:none}\n.ve-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;mix-blend-mode:overlay}\n.ve-big{position:absolute;left:50%;top:50%;width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;border:0;cursor:pointer;\n  background:var(--ve-red);color:#fff;display:grid;place-items:center;box-shadow:0 0 40px rgba(227,18,27,.7)}\n.ve-big svg{margin-left:4px}\n[data-reel].is--loading .ve-big{opacity:.55}\n[data-reel].is--loading .ve-big__ring{border-color:#fff;border-right-color:transparent;animation:veSpin .8s linear infinite}\n@keyframes veSpin{to{transform:rotate(360deg)}}\n.ve-big__ring{position:absolute;inset:-10px;border-radius:50%;border:2px solid rgba(255,255,255,.55);animation:vePulse 1.8s ease-out infinite}\n@keyframes vePulse{from{transform:scale(.9);opacity:1}to{transform:scale(1.35);opacity:0}}\n.ve-badge{position:absolute;left:14px;top:14px;display:flex;align-items:center;gap:.45em;padding:.45em .8em;border-radius:999px;\n  background:rgba(0,0,0,.62);font-size:12px;letter-spacing:.02em;pointer-events:none}\n.ve-badge__dot{width:7px;height:7px;border-radius:50%;background:var(--ve-red);box-shadow:0 0 10px var(--ve-red)}\n.ve-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.7rem;margin-top:1rem;font-size:14px}\n.ve-pp{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;cursor:pointer}\n.ve-pp .ve-i-pause{display:none}[data-reel].is--playing .ve-pp .ve-i-pause{display:inline}[data-reel].is--playing .ve-pp .ve-i-play{display:none}\n.ve-time{flex:none;font-variant-numeric:tabular-nums;opacity:.8;min-width:5.6em}\n.ve-scrub{flex:1 1 120px;min-width:0;accent-color:var(--ve-red);height:4px}\n.ve-seg{flex:none;display:flex;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:3px}\n.ve-seg button{font:inherit;font-size:13px;border:0;background:transparent;color:#fff;opacity:.7;padding:.45em .9em;border-radius:999px;cursor:pointer}\n.ve-seg button.is--on{background:#fff;color:#000;opacity:1}\n";

  // ---- the settings a viewer can tweak (defaults = the edit as designed)
  var DEFAULTS = { hue: 0, bright: 100, contrast: 100, sat: 100, warm: 0, caps: true, capS: 100, capY: 0, push: 100, shake: 100, offset: 0, voice: 100, fx: 100, off: {} };
  var CONTROLS = [
    ['Look', [
      ['hue', 'Graphics colour', 0, 359, 1, '°', 'swatch'],
      ['bright', 'Brightness', 60, 140, 1, '%'], ['contrast', 'Contrast', 60, 150, 1, '%'],
      ['sat', 'Saturation', 0, 200, 1, '%'], ['warm', 'Warmth', 0, 100, 1, '%']]],
    ['Captions', [
      ['caps', 'Show captions', 0, 0, 0, '', 'check'],
      ['capS', 'Caption size', 60, 160, 1, '%'], ['capY', 'Move captions', -500, 500, 5, 'px', 'signed']]],
    ['Motion & timing', [
      ['push', (ID === 'ism' || ID === 'min' || ID === 'kal' || ID === 'gls' || ID === 'prc') ? 'Push-in strength' : 'Punch-in strength', 0, 250, 1, '%']]
      .concat(ID === 'red' ? [['shake', 'Camera shake', 0, 250, 1, '%']] : [])
      .concat([['offset', 'Graphics timing', -0.4, 0.4, 0.02, 's', 'signed']])],
    ['Sound', [['voice', 'Voice volume', 0, 100, 1, '%'], ['fx', 'Sound effects', 0, 200, 1, '%']]]
  ];
  var REBUILD = { push: 1, shake: 1, off: 1 };

  function fmt(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  var isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  function loadS() {
    var S = JSON.parse(JSON.stringify(DEFAULTS));
    try { var j = JSON.parse(localStorage.getItem('ve-tune-' + ID) || 'null'); if (j) for (var k in j) if (k in DEFAULTS) S[k] = j[k]; } catch (e) {}
    return S;
  }
  function saveS(S) { try { localStorage.setItem('ve-tune-' + ID, JSON.stringify(S)); } catch (e) {} }

  function build(root) {
    root.setAttribute('data-reel-init', '1');
    var G = window.gsap;
    if (!G) return;
    if (!document.getElementById('ve-reel-css-' + ID)) {
      var st = document.createElement('style'); st.id = 've-reel-css-' + ID;
      st.textContent = FONT_CSS + PLAYER_CSS + SCENES.map(function (s) { return s.css; }).join('\n');
      document.head.appendChild(st);
    }
    var S = loadS();
    var slot = root.querySelector('[data-reel-player]') || root;
    slot.innerHTML =
      '<div class="ve-player">'
      + '<div class="ve-screen"><div class="ve-stage">'
      + '<div id="ve-aroll-wrap" class="ve-wrap" style="z-index:1"><video id="ve-aroll" playsinline preload="auto"></video><div class="ve-vig"></div></div>'
      + '<div id="ve-scan" class="ve-scan ve-fx" style="z-index:2"></div>'
      + '<div id="ve-cut-wrap" class="ve-wrap ve-fx" style="z-index:6"><video id="ve-cut" muted playsinline preload="auto"></video></div>'
      + SCENES.map(function (s) { return '<div class="ve-host ve-fx' + (s.cap ? ' is--cap' : '') + '" id="ve-h-' + s.id + '" style="z-index:' + s.z + '"></div>'; }).join('')
      + '</div>'
      + '<div class="ve-flash"></div>'
      + '<button type="button" class="ve-big" aria-label="Play the edit"><span class="ve-big__ring"></span><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></button>'
      + '<div class="ve-badge"><span class="ve-badge__dot"></span><span class="ve-badge__t">' + BADGE + '</span></div>'
      + '</div>'
      + '<div class="ve-bar">'
      + '<button type="button" class="ve-pp" aria-label="Play"><svg viewBox="0 0 24 24" width="18" height="18"><path class="ve-i-play" d="M8 5.5v13l10.5-6.5z" fill="currentColor"/><g class="ve-i-pause" fill="currentColor"><rect x="6.5" y="5.5" width="4" height="13" rx="1"/><rect x="13.5" y="5.5" width="4" height="13" rx="1"/></g></svg></button>'
      + '<span class="ve-time">0:00 / ' + fmt(DUR) + '</span>'
      + '<input class="ve-scrub" type="range" min="0" max="' + DUR + '" step="0.01" value="0" aria-label="Seek">'
      + '<div class="ve-seg" role="group" aria-label="Show"><button type="button" class="is--on" data-mode="edit">Edited</button><button type="button" data-mode="raw">Raw</button></div>'
      + '</div></div>';

    var screen = slot.querySelector('.ve-screen'), stage = slot.querySelector('.ve-stage');
    var aroll = slot.querySelector('#ve-aroll'), cut = slot.querySelector('#ve-cut');
    var big = slot.querySelector('.ve-big'), pp = slot.querySelector('.ve-pp'), timeEl = slot.querySelector('.ve-time');
    var scrub = slot.querySelector('.ve-scrub'), segBtns = slot.querySelectorAll('.ve-seg button'), flash = slot.querySelector('.ve-flash');
    var chaps = Array.prototype.slice.call(root.querySelectorAll('[data-ve-at]'));
    var wraps = slot.querySelectorAll('.ve-wrap');
    var useCut = !isSafari && CUTS.length > 0;
    if (!useCut) cut.parentNode.style.display = 'none';

    // load both clips into memory so seeking is instant on any host (falls back to the plain URL)
    function loadInto(v, file) {
      if (STREAM && file === SRC) { v.preload = 'auto'; v.src = BASE + file; return new Promise(function (ok) { if (v.readyState >= 2) ok(); else { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); } }); }
      return fetch(BASE + file).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (b) { v.src = URL.createObjectURL(b); })
        .catch(function () { v.src = BASE + file; })
        .then(function () { return new Promise(function (ok) { if (v.readyState >= 2) ok(); else { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); } }); });
    }
    root.classList.add('is--loading');
    var ready = Promise.all([loadInto(aroll, SRC), useCut ? loadInto(cut, 'cutout.webm') : null]).then(function () { root.classList.remove('is--loading'); seek(T); });

    // fit the stage into the screen
    function fit() { stage.style.transform = 'scale(' + (screen.clientWidth / SW) + ')'; }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(screen); else window.addEventListener('resize', fit);

    // ---- the master timeline: every scene is its own GSAP timeline, nested at its start time.
    // Rebuilt from fresh markup whenever a setting that shapes the motion changes.
    var master = null;
    function makeMaster() {
      if (master) master.kill();
      G.set([].slice.call(wraps).concat([aroll, cut, slot.querySelector('#ve-scan')]).filter(Boolean), { clearProps: 'transform,filter,opacity,visibility' });
      master = G.timeline({ paused: true });
      var span = function (el, s, d) {
        if (s > 0) master.set(el, { autoAlpha: 0 }, 0);
        master.set(el, { autoAlpha: 1 }, s);
        master.set(el, { autoAlpha: 0 }, s + d);
      };
      SCENES.forEach(function (s) {
        var host = slot.querySelector('#ve-h-' + s.id);
        G.killTweensOf(host);
        host.innerHTML = s.html;
        host.classList.toggle('is--off', !!(S.off[s.group || s.id] || (s.cap && !S.caps)));
        if (host.classList.contains('is--off')) return;
        var Q = function (sel) { return host.querySelector(sel); };
        var tl = s.fn(Q, host);
        host.querySelectorAll('[data-start]').forEach(function (el) {
          var a = parseFloat(el.getAttribute('data-start')), d = parseFloat(el.getAttribute('data-duration'));
          if (a > 0) tl.set(el, { autoAlpha: 0 }, 0);
          tl.set(el, { autoAlpha: 1 }, a);
          tl.set(el, { autoAlpha: 0 }, a + d);
        });
        span(host, s.start, s.dur);
        master.add(tl, s.start);
      });
      // footage moves for this edit: grade, layout changes, punch-ins
      (function (master, span, aroll, cut, slot, G, S) {

    var vig = slot.querySelector('.ve-vig'); if (vig) vig.style.display = 'none';
    var P = S.push / 100, A = '#ve-aroll-wrap';
    var GR = 'brightness(1.02) contrast(1.05) saturate(0.95)';
    var wrap = slot.querySelector(A), ring = wrap.querySelector('.pr-ring');
    if (!ring) { ring = document.createElement('div'); ring.className = 'pr-ring'; wrap.appendChild(ring); }
    G.set(ring, { clearProps: 'all' });
    // camera: origin 0 0; element point E stays at stage point F while the scale changes
    function cam(s, E, F) { return { x: F[0] - s * E[0], y: F[1] - s * E[1], scale: s }; }
    var NOCLIP = 'inset(0px 0px 0px 0px round 0px)';
    var tg = [A].concat(PRC_RIDE.filter(function (q) { var h = slot.querySelector(q); return h && !h.classList.contains('is--off'); }));
    master.set(tg, { transformOrigin: '0% 0%' }, 0);
    master.set(aroll, { filter: GR + ' blur(0px)', clipPath: NOCLIP }, 0);
    master.set(ring, { autoAlpha: 0 }, 0);
    function sc(s) { return 1 + (s - 1) * P; }
    var cams = PRC_CAMS.filter(function (c) { return c.m !== 'card' || !S.off.card; });
    // with the zoom-outs switched off, the shots around them simply run on
    cams.forEach(function (c, i) {
      var nx = cams[i + 1], pv = cams[i - 1], end = nx ? nx.t : DUR;
      if (c.m === 'full') {
        var d = end - c.t, s0 = sc(c.s0), s1 = sc(c.s1);
        master.fromTo(tg, cam(s0, c.E, c.E), Object.assign(cam(s1, c.E, c.E), { duration: d, ease: 'none', immediateRender: false }), c.t);
        return;
      }
      // card: the shot shrinks into a white-framed card on the light canvas, drifts, then the camera pushes back through it
      var g = geom(c), k = g.crop, Ec = [k[0] + k[2] / 2, k[1] + k[3] / 2], Fc = [g.rect[0] + g.rect[2] / 2, g.rect[1] + g.rect[3] / 2];
      var from = pv && pv.m === 'full' ? cam(sc(pv.s1), pv.E, pv.E) : cam(1, [960, 540], [960, 540]);
      var IN = 0.4, OUT = 0.24, hold = end - c.t - IN - OUT;
      master.fromTo(tg, from, Object.assign(cam(g.s, Ec, Fc), { duration: IN, ease: 'power4.inOut', immediateRender: false }), c.t);
      master.set(ring, { autoAlpha: 1, left: 0, top: 0, width: 1920, height: 1080, borderWidth: 0, borderRadius: 0 }, c.t);
      master.to(ring, Object.assign({ duration: IN, ease: 'power4.inOut' }, g.ring), c.t);
      master.fromTo(aroll, { clipPath: NOCLIP }, { clipPath: g.clip, duration: IN, ease: 'power4.inOut', immediateRender: false }, c.t);
      master.to(aroll, { filter: GR + ' blur(6px)', duration: IN / 2, ease: 'power2.in' }, c.t);
      master.to(aroll, { filter: GR + ' blur(0px)', duration: IN / 2, ease: 'power2.out' }, c.t + IN / 2);
      master.to(tg, Object.assign(cam(g.s * (1 + 0.018 * P), Ec, Fc), { duration: hold, ease: 'none' }), c.t + IN);
      var to = nx && nx.m === 'full' ? cam(sc(nx.s0), nx.E, nx.E) : cam(1, [960, 540], [960, 540]);
      master.to(tg, Object.assign(to, { duration: OUT, ease: 'power3.in' }), end - OUT);
      master.to(aroll, { clipPath: NOCLIP, duration: OUT, ease: 'power3.in' }, end - OUT);
      master.to(ring, { left: 0, top: 0, width: 1920, height: 1080, borderWidth: 0, borderRadius: 0, duration: OUT, ease: 'power3.in' }, end - OUT);
      master.set(ring, { autoAlpha: 0 }, end);
    });

      })(master, span, aroll, cut, slot, G, S);
      master.time(0.001); master.time(0);
    }

    // ---- the parts of the look that don't need a rebuild
    function applyLook() {
      var hue = S.hue ? 'hue-rotate(' + S.hue + 'deg)' : '';
      slot.querySelectorAll('.ve-host').forEach(function (h) { h.style.filter = hue; });
      var g = [];
      if (S.bright !== 100) g.push('brightness(' + S.bright / 100 + ')');
      if (S.contrast !== 100) g.push('contrast(' + S.contrast / 100 + ')');
      if (S.sat !== 100) g.push('saturate(' + S.sat / 100 + ')');
      if (S.warm) g.push('sepia(' + (S.warm / 200).toFixed(3) + ')');
      wraps.forEach(function (w) { w.style.filter = g.join(' '); });
      stage.style.setProperty('--ve-cap-s', S.capS / 100);
      stage.style.setProperty('--ve-cap-y', S.capY + 'px');
      aroll.volume = Math.max(0, Math.min(1, S.voice / 100));
    }

    // ---- sound: Web Audio buffers fired as the playhead crosses each hit
    var ctx = null, bufs = {}, rawMode = false;
    function audioInit() {
      if (ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      SFX.forEach(function (s) {
        if (bufs[s.src]) return; bufs[s.src] = 'loading';
        fetch(BASE + 'sfx/' + s.src).then(function (r) { return r.arrayBuffer(); })
          .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
          .then(function (buf) { bufs[s.src] = buf; }).catch(function () { bufs[s.src] = null; });
      });
    }
    function hit(s) {
      var buf = bufs[s.src]; if (!ctx || !buf || buf === 'loading' || !S.fx) return;
      var src = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime, vol = s.vol * S.fx / 100;
      src.buffer = buf; g.gain.value = vol; src.connect(g); g.connect(ctx.destination);
      var d = s.dur || buf.duration;
      if (s.fade) { g.gain.setValueAtTime(vol, t0 + Math.max(0, d - s.fade)); g.gain.linearRampToValueAtTime(0.0001, t0 + d); }
      src.start(t0, 0, d);
    }

    // ---- playback clock: the video leads while it runs, then a wall clock carries the outro
    var T = 0, prevT = 0, playing = false, wall = 0;
    function vidDur() { return aroll.duration || Math.min(DUR, 13.53); }
    function render() {
      master.time(Math.max(0, Math.min(T - S.offset, DUR - 0.001)));
      scrub.value = T; timeEl.textContent = fmt(T) + ' / ' + fmt(DUR);
      var on = -1; chaps.forEach(function (c, i) { if (T >= parseFloat(c.getAttribute('data-ve-at')) - 0.01) on = i; });
      chaps.forEach(function (c, i) { c.classList.toggle('is--on', i === on); });
    }
    function syncCut() {
      if (!useCut) return;
      var inWin = CUTS.some(function (w) { return T >= w[0] - 0.3 && T < w[1]; });
      if (inWin && !rawMode) {
        if (Math.abs(cut.currentTime - T) > 0.12) cut.currentTime = T;
        if (playing && cut.paused) cut.play().catch(function () {});
        if (!playing && !cut.paused) cut.pause();
      } else if (!cut.paused) cut.pause();
    }
    function setPlaying(v) {
      playing = v; root.classList.toggle('is--playing', v);
      pp.setAttribute('aria-label', v ? 'Pause' : 'Play');
    }
    function play() {
      if (root.classList.contains('is--loading')) { ready.then(play); return; }
      audioInit(); if (ctx && ctx.state === 'suspended') ctx.resume();
      if (T >= DUR - 0.02) seek(0);
      setPlaying(true); wall = performance.now();
      if (T < vidDur() - 0.05) { aroll.currentTime = T; aroll.play().catch(function () {}); }
      hideBig();
    }
    function hideBig() { if (big.style.display !== 'none' && !big.__hiding) { big.__hiding = 1; G.to(big, { autoAlpha: 0, scale: 1.4, duration: 0.35, ease: 'power2.in', onComplete: function () { big.style.display = 'none'; big.__hiding = 0; } }); } }
    function pause() { setPlaying(false); aroll.pause(); cut.pause(); }
    function seek(t) {
      T = prevT = Math.max(0, Math.min(DUR, t));
      if (T < vidDur() - 0.02) aroll.currentTime = T;
      if (useCut) cut.currentTime = T;
      wall = performance.now();
      if (playing && T < vidDur() - 0.05 && aroll.paused) aroll.play().catch(function () {});
      render(); syncCut();
    }
    function loop() {
      if (!document.body.contains(root)) { aroll.pause(); cut.pause(); return; }
      if (playing) {
        var nowMs = performance.now();
        if (!aroll.paused && !aroll.ended && aroll.currentTime > 0) T = aroll.currentTime;
        else if (T >= vidDur() - 0.06 || aroll.ended) T += (nowMs - wall) / 1000;
        wall = nowMs;
        if (!rawMode) SFX.forEach(function (s) { var at = s.at + S.offset; if (prevT < at && at <= T && T - at < 0.3) hit(s); });
        if (T >= DUR) { T = DUR; pause(); big.style.display = ''; G.killTweensOf(big); big.__hiding = 0; G.fromTo(big, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }); }
        prevT = T; render(); syncCut();
      }
      requestAnimationFrame(loop);
    }

    makeMaster(); applyLook();
    requestAnimationFrame(loop);
    // hooks for frame-accurate offline rendering
    root.__ve = { seek: function (t) { seek(t); }, pause: function () { pause(); }, video: aroll, ready: function () { return ready; }, sfx: SFX, dur: DUR };

    big.addEventListener('click', play);
    pp.addEventListener('click', function () { playing ? pause() : play(); });
    screen.addEventListener('click', function (e) { if (e.target.closest('.ve-big')) return; playing ? pause() : play(); });
    scrub.addEventListener('input', function () { hideBig(); seek(parseFloat(scrub.value)); });
    aroll.addEventListener('ended', function () { wall = performance.now(); });
    chaps.forEach(function (c) {
      c.addEventListener('click', function (e) {
        e.preventDefault();
        seek(parseFloat(c.getAttribute('data-ve-at')));
        if (!playing) play();
        var r = screen.getBoundingClientRect();
        if (r.bottom < 80 || r.top > window.innerHeight - 80) screen.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    // edited vs raw: the effects layer wipes away with a flash
    segBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var raw = b.getAttribute('data-mode') === 'raw'; if (raw === rawMode) return;
        rawMode = raw;
        segBtns.forEach(function (x) { x.classList.toggle('is--on', x === b); });
        G.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 0.5, ease: 'power2.out' });
        stage.classList.toggle('is--raw', raw);
        syncCut();
      });
    });

    // ---- the Customise panel
    var tuneSlot = root.querySelector('[data-reel-tune]');
    var tune = document.createElement('div'); tune.className = 've-tune'; tune.style.setProperty('--ve-red', ID === 'ism' ? '#5b7cff' : ACCENT);
    function shown(v, c) { return c[6] === 'check' ? '' : ((c[6] === 'signed' && v > 0 ? '+' : '') + (c[4] < 1 ? (+v).toFixed(2) : v) + c[5]); }
    var html = '<button type="button" class="ve-tune__toggle" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg><span>Customise the edit</span></button>'
      + '<div class="ve-tune__body" hidden><div class="ve-tune__grid">';
    CONTROLS.forEach(function (grp) {
      html += '<fieldset class="ve-tune__grp"><legend>' + grp[0] + '</legend>';
      grp[1].forEach(function (c) {
        var k = c[0];
        if (c[6] === 'check') { html += '<label class="ve-tune__check"><input type="checkbox" data-k="' + k + '"' + (S[k] ? ' checked' : '') + '><span>' + c[1] + '</span></label>'; return; }
        html += '<label class="ve-tune__row"><span class="ve-tune__lab">' + c[1] + '<output data-o="' + k + '">' + shown(S[k], c) + '</output></span>'
          + '<input type="range" data-k="' + k + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + S[k] + '"></label>';
        if (c[6] === 'swatch') html += '<div class="ve-tune__sw">' + [0, 40, 120, 170, 220, 300].map(function (h) { return '<button type="button" data-hue="' + h + '" aria-label="Colour ' + h + '" style="background:' + ACCENT + ';filter:hue-rotate(' + h + 'deg)"></button>'; }).join('') + '</div>';
      });
      html += '</fieldset>';
    });
    html += '<fieldset class="ve-tune__grp is--shots"><legend>Shots</legend>'
      + (function () { var seen = {}; return SCENES.filter(function (s) { var g = s.group || s.id; if (s.cap || seen[g]) return false; seen[g] = 1; return true; }); })().map(function (s) { var g = s.group || s.id; return '<label class="ve-tune__check"><input type="checkbox" data-shot="' + g + '"' + (S.off[g] ? '' : ' checked') + '><span>' + (s.label || g) + '</span></label>'; }).join('')
      + '</fieldset></div><div class="ve-tune__foot"><span class="ve-tune__note">Changes apply instantly and are remembered on this device.</span><button type="button" class="ve-tune__reset">Reset to the original edit</button></div></div>';
    tune.innerHTML = html;
    (tuneSlot || slot.querySelector('.ve-player')).appendChild(tune);
    var body = tune.querySelector('.ve-tune__body'), tog = tune.querySelector('.ve-tune__toggle');
    tog.addEventListener('click', function () {
      var open = body.hidden; body.hidden = !open; tog.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) G.fromTo(body, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
    });
    var rebuildT = 0;
    function changed(k) {
      saveS(S);
      if (REBUILD[k] || k === 'caps') { clearTimeout(rebuildT); rebuildT = setTimeout(function () { makeMaster(); applyLook(); render(); }, 60); }
      else { applyLook(); render(); }
    }
    function ctrlOf(k) { var r = null; CONTROLS.forEach(function (g) { g[1].forEach(function (c) { if (c[0] === k) r = c; }); }); return r; }
    tune.addEventListener('input', function (e) {
      var el = e.target, k = el.getAttribute('data-k'), sh = el.getAttribute('data-shot');
      if (k) { S[k] = el.type === 'checkbox' ? el.checked : parseFloat(el.value); var o = tune.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = shown(S[k], ctrlOf(k)); changed(k); }
      else if (sh) { if (el.checked) delete S.off[sh]; else S.off[sh] = 1; changed('off'); }
    });
    tune.addEventListener('click', function (e) {
      var sw = e.target.closest('[data-hue]');
      if (sw) { S.hue = +sw.getAttribute('data-hue'); var r = tune.querySelector('[data-k="hue"]'); r.value = S.hue; tune.querySelector('[data-o="hue"]').textContent = S.hue + '°'; changed('hue'); }
      if (e.target.closest('.ve-tune__reset')) {
        S = JSON.parse(JSON.stringify(DEFAULTS)); saveS(S);
        tune.querySelectorAll('[data-k]').forEach(function (el) { var k = el.getAttribute('data-k'); if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k]; var o = tune.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = shown(S[k], ctrlOf(k)); });
        tune.querySelectorAll('[data-shot]').forEach(function (el) { el.checked = true; });
        makeMaster(); applyLook(); render();
      }
    });

    // pause when the player scrolls out of view
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && playing) pause(); }); }, { threshold: 0.15 }).observe(screen);
    document.fonts && document.fonts.load('700 46px "VE Inter"').then(function () { render(); });
    render();
  }

  function init() { document.querySelectorAll('[data-reel="' + ID + '"]:not([data-reel-init])').forEach(build); }
  window.anvReels = window.anvReels || {};
  window.anvReels[ID] = { init: init };
  init();
})();
