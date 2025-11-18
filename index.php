<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

$path = $_SERVER['REQUEST_URI'];

if ($path === "/ping") {
    echo json_encode([
        "ok" => true,
        "msg" => "API PHP index.php funcionando!"
    ]);
    exit;
}

echo json_encode([
    "status" => "online",
    "version" => "index.php"
]);
