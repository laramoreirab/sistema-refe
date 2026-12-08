import { IconCheck } from "@/components/icons";

export function SuccessMark({ className = "" }) {
  return (
    <div className={`relative mx-auto h-36 w-36 md:h-40 md:w-40 ${className}`}>
      {Array.from({ length: 8 }).map((_, index) => (
        <span
          key={index}
          className="absolute left-1/2 top-1/2 h-4 w-1.5 rounded-full bg-sun-deep md:h-5 md:w-2 md:[--ray-offset:-68px]"
          style={{
            transform: `translate(-50%, -50%) rotate(${index * 45}deg) translateY(var(--ray-offset, -58px))`,
          }}
        />
      ))}
      <div className="absolute inset-6 grid place-items-center rounded-full bg-brand text-white shadow-[0_14px_30px_rgba(26,125,69,0.28)] md:inset-7">
        <IconCheck className="h-12 w-12 md:h-14 md:w-14" />
      </div>
    </div>
  );
}
