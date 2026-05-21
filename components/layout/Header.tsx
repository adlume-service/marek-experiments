import Image from "next/image";

export default function Header() {
  return (
    <header className="relative z-[1] flex items-center justify-between gap-[18px] w-[min(100%,1010px)] mx-auto min-h-[38px] pt-[14px]">
      <Image
        src="/assets/adlume-logo.svg"
        alt="AdLume"
        width={118}
        height={30}
        className="w-[118px] h-auto"
        priority
      />
    </header>
  );
}
