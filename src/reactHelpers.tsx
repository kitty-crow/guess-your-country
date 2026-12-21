import type { ReactElement, JSXElementConstructor } from "react";

export type Markup = ReactElement<object, string | JSXElementConstructor<object>>;
import { renderToStaticMarkup } from "react-dom/server";

/**
 * Renders TSX into a static HTML string.
 *
 * @param {Markup} node
 * @returns {string}
 */
export function render2Mkup(node: Markup): string {
    return renderToStaticMarkup(<>{node}</>);
}

/**
 * Renders TSX into a DocumentFragment.
 *
 * @param {Markup} node
 * @returns {DocumentFragment}
 */
export function render2Frag(node: Markup): DocumentFragment {
    const template = document.createElement("template");
    template.innerHTML = render2Mkup(node);
    return template.content.cloneNode(true) as DocumentFragment;
}

/**
 * Waits for a given number of paint cycles.
 *
 * @param {number} cycles
 * @returns {Promise<void>}
 */
export async function waitForDomPaint(cycles = 2): Promise<void> {
    for (let i = 0; i < cycles; i += 1) {
        await new Promise<void>((resolve) => {
            requestAnimationFrame(() => resolve());
        });
    }
}
