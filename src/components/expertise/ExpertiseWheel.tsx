import { Bot, Braces, Layers3, MonitorSmartphone, Server, Wrench, BrainCircuit, Database, Workflow, Cpu, type LucideIcon } from 'lucide-react';
import { EXPERTISE } from '../../data/expertise';

interface ExpertiseWheelProps {
  activeIndex: number;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
}

const CX = 500;
const CY = 500;
const OUTER = 450;
const INNER = 285;
const MID = (OUTER + INNER) / 2;
const SEGMENT = 360 / EXPERTISE.length;
const GAP = 1;

const ICONS: Record<string, LucideIcon> = {
  agentic: Bot,
  application: MonitorSmartphone,
  languages: Braces,
  backend: Server,
  tooling: Wrench,
  frontend: Layers3,
  ai: BrainCircuit,
  database: Database,
  deployment: Workflow,
  systems: Cpu,
};

function point(radius: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: CX + radius * Math.sin(radians),
    y: CY - radius * Math.cos(radians),
  };
}

function segmentPath(centerAngle: number) {
  const half = (SEGMENT - GAP) / 2;
  const start = centerAngle - half;
  const end = centerAngle + half;
  const a = point(OUTER, start);
  const b = point(OUTER, end);
  const c = point(INNER, end);
  const d = point(INNER, start);

  return [
    `M ${a.x} ${a.y}`,
    `A ${OUTER} ${OUTER} 0 0 1 ${b.x} ${b.y}`,
    `L ${c.x} ${c.y}`,
    `A ${INNER} ${INNER} 0 0 0 ${d.x} ${d.y}`,
    'Z',
  ].join(' ');
}

export default function ExpertiseWheel({ activeIndex, reducedMotion, onSelect }: ExpertiseWheelProps) {
  const rotation = -activeIndex * SEGMENT;
  const motion = reducedMotion ? 'none' : 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)';

  return (
    <svg
      viewBox="0 0 1000 560"
      className="expertise-wheel"
      aria-hidden="true"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      <defs>
        <clipPath id="wheel-window">
          <rect x="0" y="0" width="1000" height={CY} />
        </clipPath>
      </defs>

      <g clipPath="url(#wheel-window)">
        <g
          className="wheel-rotor"
          style={{
            transform: `rotate(${rotation}deg)`,
            transformOrigin: `${CX}px ${CY}px`,
            transformBox: 'view-box',
            transition: motion,
          }}
        >
          {EXPERTISE.map((category, index) => {
            const Icon = ICONS[category.id] ?? Layers3;
            const centerAngle = index * SEGMENT;
            const iconPoint = point(MID, centerAngle);
            const active = index === activeIndex;

            return (
              <g
                key={category.id}
                className={`wheel-segment ${active ? 'is-active' : ''}`}
                onClick={() => onSelect(index)}
              >
                <title>{category.title}</title>
                <path d={segmentPath(centerAngle)} className="wheel-segment__shape" />

                <g
                  className="wheel-segment__content"
                  style={{
                    // Cancel the stage's vertical flattening for content only.
                    // The segment geometry retains its wide, shallow arc.
                    transform: `rotate(${-rotation}deg) scaleY(${1 / 0.72})`,
                    transformOrigin: `${iconPoint.x}px ${iconPoint.y}px`,
                    transformBox: 'view-box',
                    transition: motion,
                  }}
                >
                  <Icon
                    x={iconPoint.x - 15}
                    y={iconPoint.y - 23}
                    width={30}
                    height={30}
                    strokeWidth={1.7}
                    className="wheel-segment__icon"
                  />
                  <text x={iconPoint.x} y={iconPoint.y + 31} className="wheel-segment__label">
                    {category.shortTitle}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

      </g>

      <path d={`M ${CX - OUTER - 9} ${CY} A ${OUTER + 9} ${OUTER + 9} 0 0 1 ${CX + OUTER + 9} ${CY}`} className="wheel-rim" />
      <path d={`M ${CX - INNER + 8} ${CY} A ${INNER - 8} ${INNER - 8} 0 0 1 ${CX + INNER - 8} ${CY}`} className="wheel-rim wheel-rim--inner" />
      <path d={`M ${CX} ${CY - OUTER - 30} l 7 11 -7 11 -7 -11 Z`} className="wheel-pointer" />
    </svg>
  );
}
