// This is the service worker script that runs in the background.

// Listen for messages from the popup script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.command === "start") {
    // Read the end time from storage
    chrome.storage.local.get("endTime", (result) => {
      if (result.endTime) {
        const delayInMinutes = (result.endTime - Date.now()) / 60000;
        // Ensure delay is not negative before creating alarm
        if (delayInMinutes > 0) {
          chrome.alarms.create("countdownTimer", {
            delayInMinutes: delayInMinutes,
          });
        }
      }
    });
  } else if (request.command === "pause") {
    // When paused, we only need to clear the alarm.
    chrome.alarms.clear("countdownTimer");
  } else if (request.command === "reset") {
    // Clear the alarm
    chrome.alarms.clear("countdownTimer");

    // FIX: Sirf timer ka data delete karein, 'userPresets' ko chhod dein
    chrome.storage.local.remove([
      "endTime",
      "timerState",
      "totalDuration",
      "remainingOnPause",
    ]);
  }
});

// Listen for when the alarm goes off
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "countdownTimer") {
    // Create a system notification
    chrome.notifications.create({
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: "Time's Up!",
      message: "Your countdown timer has finished.",
      priority: 2,
    });

    // FIX: Timer khatam hone par bhi sirf timer ka data hatayein
    chrome.storage.local.remove([
      "endTime",
      "timerState",
      "totalDuration",
      "remainingOnPause",
    ]);
  }
});
