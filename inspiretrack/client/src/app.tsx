import React from 'react';
import { Route, Routes } from 'react-router-dom';
import LibraryPage from './pages/library';
import NotFound from './pages/NotFound/NotFound';

const RoutesComponent: React.FC = () => (
  <Routes>
    <Route index element={<LibraryPage />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default RoutesComponent;
