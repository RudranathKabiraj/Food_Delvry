$TaskName = "GlassBiteDailyPostgresBackup"
$Action = New-ScheduledTaskAction -Execute "node.exe" -Argument "d:\Food_Delvry\scripts\backup-postgres.mjs" -WorkingDirectory "d:\Food_Delvry"
$Trigger = New-ScheduledTaskTrigger -Daily -At 2:00AM
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Description "Daily gzipped PostgreSQL backup for GlassBite" -Force
Write-Host "Scheduled task '$TaskName' registered to run daily at 2:00 AM."
