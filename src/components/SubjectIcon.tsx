import {
  Atom,
  BookOpen,
  Box,
  Brain,
  Code2,
  Compass,
  Cpu,
  Orbit,
  Sigma,
  Terminal,
} from 'lucide-react';

interface SubjectIconProps {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}

export function SubjectIcon({ name, className = 'w-5 h-5', style }: SubjectIconProps) {
  switch (name) {
    case 'Sigma':
      return <Sigma className={className} style={style} />;
    case 'Terminal':
      return <Terminal className={className} style={style} />;
    case 'Compass':
      return <Compass className={className} style={style} />;
    case 'Box':
      return <Box className={className} style={style} />;
    case 'Orbit':
      return <Orbit className={className} style={style} />;
    case 'Atom':
      return <Atom className={className} style={style} />;
    case 'Cpu':
      return <Cpu className={className} style={style} />;
    case 'Brain':
      return <Brain className={className} style={style} />;
    case 'Code2':
      return <Code2 className={className} style={style} />;
    default:
      return <BookOpen className={className} style={style} />;
  }
}
