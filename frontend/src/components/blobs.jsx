const layouts = {
  boasVindas: [
    { src: "/mancha1.png", className: "-left-[14%] -top-[18%] w-[280px] opacity-90 md:w-[420px] lg:w-[520px]" },
    { src: "/mancha3.png", className: "-right-[18%] -top-[8%] w-[220px] opacity-80 md:w-[300px] lg:w-[360px]" },
    { src: "/mancha2.png", className: "-bottom-[22%] -left-[12%] w-[340px] md:w-[480px] lg:w-[600px]" },
    { src: "/mancha4.png", className: "-bottom-[16%] -right-[14%] w-[200px] opacity-80 md:w-[280px]" },
  ],
  senha: [
    { src: "/mancha1.png", className: "-left-[18%] top-[6%] w-[260px] md:w-[360px] lg:w-[420px]" },
    { src: "/mancha2.png", className: "-right-[16%] -top-[20%] w-[240px] opacity-90 md:w-[320px]" },
    { src: "/mancha4.png", className: "-bottom-[20%] -right-[12%] w-[300px] md:w-[420px] lg:w-[500px]" },
  ],
  validada: [
    { src: "/mancha1.png", className: "-left-[16%] -top-[16%] w-[280px] md:w-[380px] lg:w-[460px]" },
    { src: "/mancha2.png", className: "-bottom-[24%] -left-[10%] w-[320px] md:w-[460px] lg:w-[540px]" },
    { src: "/mancha3.png", className: "-bottom-[12%] -right-[14%] w-[240px] opacity-90 md:w-[320px] lg:w-[380px]" },
  ],
  creditos: [
    { src: "/mancha1.png", className: "-right-[12%] -top-[16%] w-[260px] md:w-[360px] lg:w-[440px]" },
    { src: "/mancha2.png", className: "-bottom-[22%] left-[8%] w-[300px] md:w-[420px] lg:w-[520px]" },
    { src: "/mancha3.png", className: "-bottom-[14%] -left-[16%] w-[220px] opacity-80 md:w-[300px]" },
    { src: "/mancha4.png", className: "-right-[12%] top-[28%] w-[160px] opacity-70 md:w-[220px]" },
  ],
  extrato: [
    { src: "/mancha1.png", className: "-left-[12%] top-[18%] w-[220px] opacity-80 md:w-[300px] lg:w-[360px]" },
    { src: "/mancha3.png", className: "-right-[16%] -top-[18%] w-[240px] opacity-70 md:w-[320px]" },
    { src: "/mancha2.png", className: "-bottom-[24%] -left-[8%] w-[300px] md:w-[420px] lg:w-[500px]" },
    { src: "/mancha4.png", className: "-bottom-[18%] -right-[12%] w-[220px] opacity-80 md:w-[300px]" },
  ],
};

export function Blobs({ variant }) {
  const items = layouts[variant] ?? [];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map((item) => (
        <img
          key={item.src + item.className}
          src={item.src}
          alt=""
          className={`absolute select-none ${item.className}`}
        />
      ))}
    </div>
  );
}
