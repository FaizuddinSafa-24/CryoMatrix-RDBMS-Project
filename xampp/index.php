<?php
// Use the same markup in both modes, keeping fragment navigation on this URL.
$html=file_get_contents(__DIR__.'/../docs/index.html');
$html=str_replace(['href="assets/','href="style.css"','src="seed.js"','src="model.js"','src="sql/workbench.js"','src="app.js"'],
    ['href="../docs/assets/','href="../docs/style.css"','','src="../docs/model.js"','src="../docs/sql/workbench.js"','src="../docs/app.js"'],$html);
$html=str_replace('<script defer ></script>','',$html);
echo str_replace('<head>','<head><script>window.CRYO_CONFIG={api:"./api.php",assets:"../docs/assets/"}</script>',$html);
