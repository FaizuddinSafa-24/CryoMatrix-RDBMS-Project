<?php
// Use the same markup in both modes, keeping fragment navigation on this URL.
$html=file_get_contents(__DIR__.'/../docs/index.html');
$html=str_replace(['href="assets/','href="style.css"','src="seed.js"','src="model.js"','src="sql/workbench.js"','src="app.js"'],
    ['href="../docs/assets/','href="../docs/style.css"','','src="../docs/model.js"','src="../docs/sql/workbench.js"','src="../docs/app.js"'],$html);
$html=str_replace('<script defer ></script>','',$html);
$config=json_encode([
    'api'=>'./api.php',
    'assets'=>'../docs/assets/',
    'engineLabel'=>getenv('CRYO_ENGINE_LABEL')?:'MariaDB · XAMPP'
],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
echo str_replace('<head>','<head><script>window.CRYO_CONFIG='.$config.'</script>',$html);
