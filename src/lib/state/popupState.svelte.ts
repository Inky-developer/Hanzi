import type { DictEntryOrComponent } from '#lib/dictionary/types.ts';

type PopupState = {
	anchorElement: HTMLElement;
	entry: DictEntryOrComponent;
};
let popupState = $state.raw<PopupState | null>(null);

export const getPopupState = () => popupState;

export const showPopup = (anchorElement: HTMLElement, entry: DictEntryOrComponent) => {
	popupState = { anchorElement, entry };
};

export const hidePopup = () => {
	popupState = null;
};
