// Functional note placed under the title of a schematic block, or as a caption inside/outside it.

export type BlockBox = {
	schX: number;
	schY: number;
	width: number;
	height: number;
};

type DescriptionProps = {
	text: string;
	box: BlockBox;
	position?: "top" | "bottom" | "above" | "below";
};

export const Description = ({ text, box, position = "top" }: DescriptionProps) => {
	const top = box.schY + box.height / 2;
	const bottom = box.schY - box.height / 2;
	const schY = {
		top: top - 0.7,
		bottom: bottom + 0.35,
		above: top + 0.15,
		below: bottom - 0.15,
	}[position];
	return (
		<schematictext
			text={text}
			schX={box.schX - box.width / 2 + 0.25}
			schY={schY}
			anchor={position === "top" || position === "below" ? "top_left" : "bottom_left"}
			fontSize={0.18}
			color="#555"
		/>
	);
};
