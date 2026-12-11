import React from 'react';
import SlickSlider from 'react-slick';
import ServerBanner from './ServerBanner';

const Slider = SlickSlider?.default ?? SlickSlider;
const background1 = '/backgrounds/background1.jpg';
const background2 = '/backgrounds/background2.jpg';
const background3 = '/backgrounds/background3.png';

const HeroSection = () => {
  const backgroundSliderSettings = {
    dots: true,
    infinite: true,
    speed: 500,
    fade: true,
    autoplay: true,
    autoplaySpeed: 5000,
    arrows: false,
  };

  const screenshotSliderSettings = {
    dots: false,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: false,
    autoplay: true,
    autoplaySpeed: 5000,
  };

  return (
    <div className="relative pb-10 pt-20 overflow-hidden bg-gradient-to-r from-green-400 to-green-500">
      <Slider {...backgroundSliderSettings} className="absolute top-0 left-0 w-full h-full">
        <div className="bg-cover bg-center h-full" style={{ backgroundImage: `url(${background1})` }}></div>
        <div className="bg-cover bg-center h-full" style={{ backgroundImage: `url(${background2})` }}></div>
        <div className="bg-cover bg-center h-full" style={{ backgroundImage: `url(${background3})` }}></div>
      </Slider>

      <div className="flex flex-col 2xl:flex-row justify-center items-center 2xl:items-stretch gap-4 h-full relative z-10 px-4">
        <div className="flex flex-col md:flex-row md:items-center w-full max-w-6xl px-6 py-8 bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] rounded-lg shadow-lg border border-border transition-colors duration-200">
          <div className="w-full md:w-[45%] md:pr-8 mb-6 md:mb-0">
            <h1 className="text-4xl font-bold mb-4">Cable Creative Roleplay</h1>
            <h2 className="text-2xl font-semibold mb-4 text-gray-800 dark:text-green-400">An Unturned Creative Roleplay Experience Like No Other!</h2>
            <p className="text-lg text-gray-700 dark:text-[#a1a1aa]">
            Founded in 2020, Cable Creative Roleplay has been the go-to place for fans of creative roleplay. We offer an experience like no other, with multiple different roleplay opportunities available to you. You can play around with plugins such as Crypto & Garages, and also get involved with the community by joining some of the many groups we have on offer. Come join us to find out more!
            </p>
          </div>
          
          <div className="w-full md:w-[55%]">
            <Slider {...screenshotSliderSettings}>
              <div>
                <img src={background1} alt="Screenshot 1" className="w-full h-64 sm:h-72 md:h-80 2xl:h-[330px] object-cover rounded-lg shadow-md"/>
              </div>
              <div>
                <img src={background2} alt="Screenshot 2" className="w-full h-64 sm:h-72 md:h-80 2xl:h-[330px] object-cover rounded-lg shadow-md"/>
              </div>
              <div>
                <img src={background3} alt="Screenshot 3" className="w-full h-64 sm:h-72 md:h-80 2xl:h-[330px] object-cover rounded-lg shadow-md"/>
              </div>
            </Slider>
          </div>
        </div>
        <ServerBanner />
      </div>
    </div>
  );
};

export default HeroSection;
