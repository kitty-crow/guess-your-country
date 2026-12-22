# gameLayout

`bindGameLayout` returns a fitter called after each game screen is rendered.
It measures the sticky header and viewport, enabling compact spacing when
necessary. Viewport and header resize events repeat the measurement. A focused answer field retains its layout until focus leaves it. The module re-exports `render2Frag`, which turns a `Markup` TSX element into a DOM fragment for mounting a game screen. The page uses proximity
scroll snap on the game stage, disabled for a focused text field, short
viewports and reduced-motion preferences. Content is never clipped to fit.
