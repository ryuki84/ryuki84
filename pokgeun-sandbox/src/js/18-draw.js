/* 3D 그리기 진입점 (2D 화면은 2026-12-23 정리) */
function draw() { if (!R3) return; frameNo++; groups(); if (started && !WORLD) getWorld(); if (cv.style.visibility === "hidden") cv.style.visibility = ""; G.cursor.visible = false; if (scene === "home") drawHome(); else if (scene === "dun") drawDun(); else drawVillage(); }
