# Polish Notes
Theres are minor cosmetic notes that need to be addressed the next time we do some code building. Mark each of these "Done" whenever they are complete.

2/18/26
* **Done** - Viewport gets distorted when opening and closing activity log on bottom of screen. Sometimes opening and closing viewport will not only distort everything on the screen for a moment, but will sometimes push sprites to different locations on the screen.
  - Fixed by converting activity log to an overlay that sits on top of terrarium instead of pushing it up
  - Canvas now stays at constant size (100vh), no more resize distortion
  - Panel uses fixed positioning with semi-transparent backdrop
  - Much less disruptive to the user experience
* **Done** - On mobile, you cannot see the speed factor when you tap to change it, the "1x, 2x, 5x" bleeds outside the visible area of the button.
  - Fixed by shortening button text from "Speed: 1x" to just "1x" - more mobile-friendly 
* Icon to open and close activity log should maybe be a little more obvious. 
* Don't know if this can be fixed but touch / click response is a little buggy, laggy, and imperfect. Are there ways to make the touch / click UI more fluid? Happy to make tradeoffs for simplicity - if this is the best we can do, I'm happy to stick here. 