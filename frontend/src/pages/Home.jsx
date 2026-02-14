import { Link } from 'react-router-dom';

export default function Home() {
  const features = [
    { img: 'https://i.pinimg.com/736x/18/15/23/181523647878c72690cba9ee7056a7af.jpg', title: 'Инструменты', desc: 'Гитары, синтезаторы, укулеле и многое другое', to: '/catalog' },
    { img: 'https://i.pinimg.com/736x/69/68/12/696812763bf5cfb9df79bea570057db6.jpg', title: 'Уроки', desc: 'Индивидуальные занятия с преподавателями', to: '/catalog' },
    { img: 'https://i.pinimg.com/1200x/51/a7/b1/51a7b11ae5504d67e890409638a89c9e.jpg', title: 'Удобство', desc: 'Корзина, доставка, личный кабинет', to: '/cart' },
  ];
  return (
    <div className="home-page">
      <div className="home-hero">
        <h1>SoundWave</h1>
        <p className="home-tagline">Музыкальный магазин</p>
        <p className="home-desc">
          Инструменты, аксессуары, уроки и услуги для музыкантов
        </p>
        <Link to="/catalog" className="home-cta">Перейти в каталог</Link>
      </div>
      <div className="home-features">
        {features.map((f) => (
          <Link key={f.title} to={f.to} className="home-feature">
            <img src={f.img} alt={f.title} className="home-feature-image" />
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
