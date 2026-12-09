const COMPONENT_COLORS = [
	'light-dark(hsl(188 75% 20%), hsl(186 60% 62%))',
	'light-dark(hsl(10 70% 30%), hsl(14 80% 70%))',
	'light-dark(hsl(36 90% 22%), hsl(44 85% 64%))',
	'light-dark(hsl(275 45% 30%), hsl(275 55% 75%))',
	'light-dark(hsl(125 50% 20%), hsl(120 40% 62%))'
];

/** CSS color of the component at `index` in the components of a character */
export const componentColor = (index: number): string =>
	COMPONENT_COLORS[index % COMPONENT_COLORS.length];
