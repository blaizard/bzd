// Functional note placed under the title of a schematic block, or as a caption above it.

export type BlockBox = {
	schX: number;
	schY: number;
	width: number;
	height: number;
};

type DescriptionProps = {
	text: string;
	box: BlockBox;
	position?: "top" | "bottom" | "above";
};

export const Description = ({ text, box, position = "top" }: DescriptionProps) => {
	const isBottom = position === "bottom";
	const isAbove = position === "above";
	return (
		<schematictext
			text={text}
			schX={box.schX - box.width / 2 + 0.25}
			schY={isAbove ? box.schY + box.height / 2 + 0.15 : isBottom ? box.schY - box.height / 2 + 0.35 : box.schY + box.height / 2 - 0.7}
			anchor={isAbove || isBottom ? "bottom_left" : "top_left"}
			fontSize={0.18}
			color="#555"
		/>
	);
};
