import Svg, { Circle, Path } from 'react-native-svg';

/** The echo mark from the prototype header: a dot with two pairs of arcs. */
export function EchoMark({ color, size = 44 }: { color: string; size?: number }) {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Circle cx={22} cy={22} r={3.5} fill={color} />
      <Path d="M12.5 12.5a13.4 13.4 0 0 0 0 19" opacity={0.85} {...stroke} />
      <Path d="M6.5 6.5a21.9 21.9 0 0 0 0 31" opacity={0.45} {...stroke} />
      <Path d="M31.5 12.5a13.4 13.4 0 0 1 0 19" opacity={0.85} {...stroke} />
      <Path d="M37.5 6.5a21.9 21.9 0 0 1 0 31" opacity={0.45} {...stroke} />
    </Svg>
  );
}
