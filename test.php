<?php

$servername = "127.0.0.1";
$username   = "root";
$password   = "";
$dbname     = "nniccraft_db";

try {
    $conn = new PDO(
        "mysql:host=$servername;port=3306;dbname=$dbname;charset=utf8mb4",
        $username,
        $password
    );

    // set the PDO error mode to exception
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    echo "Connected successfully to " . $dbname . "\n";
} catch (PDOException $e) {
    echo "Connection failed: " . $e->getMessage() . "\n";
}