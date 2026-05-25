import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Topbar from './Topbar';

export default function Layout() {
  const [search, setSearch] = useState('');

  return (
    <div className="app">
      <Navbar />
      <div className="main">
        <Topbar search={search} setSearch={setSearch} />
        <div className="content-wrap">
          <Outlet context={{ search }} />
        </div>
      </div>
    </div>
  );
}
