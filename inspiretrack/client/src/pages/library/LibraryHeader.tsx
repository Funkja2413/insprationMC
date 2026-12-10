import type { FC, ReactNode } from 'react';
import { ChartNoAxesCombined, Compass, Lightbulb } from 'lucide-react';
import { TabsList, TabsTrigger } from '@client/src/components/ui/tabs';
import './library-header.css';

interface LibraryHeaderProps {
  account: ReactNode;
}

const LibraryHeader: FC<LibraryHeaderProps> = ({ account }) => (
  <header className="library-site-header">
    <div className="library-site-brand">
      <span className="library-site-mark" aria-hidden="true"><Compass size={18} /></span>
      <h1>InspireTrack</h1>
    </div>
    <TabsList className="library-site-nav" aria-label="主要功能">
      <TabsTrigger value="inspiration" className="library-site-tab">
        <Lightbulb aria-hidden="true" />
        追逐灵感
      </TabsTrigger>
      <TabsTrigger value="tracking" className="library-site-tab">
        <ChartNoAxesCombined aria-hidden="true" />
        追踪数据
      </TabsTrigger>
    </TabsList>
    <div className="library-site-account">{account}</div>
  </header>
);

export default LibraryHeader;
