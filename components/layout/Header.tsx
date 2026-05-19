import Image from "next/image";

export default function Header() {
  return (
    <header className="brand-bar">
      <Image src="/assets/adlume-logo.svg" alt="AdLume" width={118} height={30} className="logo" priority />
    </header>
  );
}
