import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/legacy.css';
import './styles/app.css';

// 3~4장: JSX와 엘리먼트 렌더링. 수업 자료의 createRoot 방식을 사용합니다.
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
