{
  description = "Local web and TUI diff review UI";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      packages = forAllSystems (
        pkgs:
        let
          pkg = builtins.fromJSON (builtins.readFile ./package.json);
        in
        rec {
          default = skepsis;
          skepsis = pkgs.buildNpmPackage {
            pname = "skepsis";
            inherit (pkg) version;
            src = ./.;

            nodejs = pkgs.nodejs_24;
            nativeBuildInputs = [ pkgs.makeWrapper ];
            npmDepsHash = "sha256-Ku+Plgh94UBglaxUniH0n6RYfKLf6VX7WS1Tr70U+5E=";
            npmDepsFetcherVersion = 2;

            env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1";

            installPhase = ''
              runHook preInstall
              mkdir -p $out/lib/skepsis $out/bin
              cp -r dist package.json $out/lib/skepsis/
              makeWrapper ${pkgs.nodejs_24}/bin/node $out/bin/skepsis \
                --add-flags "$out/lib/skepsis/dist/cli.js"
              runHook postInstall
            '';
          };
        }
      );

      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [ pkgs.nodejs_24 ];
        };
      });
    };
}
