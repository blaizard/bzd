// Functional note placed under the title of a schematic block.

export type BlockBox = {
	schX: number;
	schY: number;
	width: number;
	height: number;
};

type DescriptionProps = {
	text: string;
	box: BlockBox;
	position?: "top" | "bottom";
};

export const Description = ({ text, box, position = "top" }: DescriptionProps) => {
	const isBottom = position === "bottom";
	return (
		<schematictext
			text={text}
			schX={box.schX - box.width / 2 + 0.25}
			schY={isBottom ? box.schY - box.height / 2 + 0.35 : box.schY + box.height / 2 - 0.7}
			anchor={isBottom ? "bottom_left" : "top_left"}
			fontSize={0.18}
			color="#555"
		/>
	);
};
