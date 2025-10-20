import React from 'react';
import FireworksBackground from './components/FireworksBackground';
import Header from './components/Header'; // nếu có
import Footer from './components/Footer'; // nếu có
import AppRoutes from './routes/AppRoutes';

const App: React.FC = () => {
  return (
    <>
      <FireworksBackground/>
      <Header />
      <AppRoutes />
      <Footer />
    </>
  );
};

export default App;
