import React from 'react';
import { useParams } from 'react-router';
import { Redirect } from 'react-router-dom';
import Help from './Help';
import './Page.css';

const Page: React.FC = () => {
  const { name } = useParams<{ name?: string }>();
  const normalized = String(name || '').trim().toLowerCase();

  if (normalized === 'students' || normalized === 'student-section') {
    return <Redirect to="/student-section" />;
  }

  if (normalized === 'help') {
    return <Help />;
  }

  const role = localStorage.getItem('userRole');
  if (role === 'professor') {
    return <Redirect to="/page/professor" />;
  }
  return <Redirect to="/page/student" />;
};

export default Page;
