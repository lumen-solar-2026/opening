# GitHub Pages 배포

1. ZIP을 풀고 GitHub 저장소(기본 브랜치 main)의 루트에 내부 파일과 폴더를 올립니다. ZIP 파일 자체나 상위 폴더를 올리는 것이 아닙니다. 숨김 폴더 `.github`도 포함하세요. GitHub Desktop 또는 git push 권장.
2. GitHub 저장소 Settings → Pages → Build and deployment → Source → GitHub Actions 선택.
3. Actions 탭의 Deploy LUMEN & SOLAR to GitHub Pages 워크플로를 실행합니다. (Run workflow → main.)
4. 성공하면 Settings → Pages 또는 Actions의 배포 URL에서 확인합니다.

저장소 이름은 자유입니다. 배포 경로는 configure-pages에서 자동으로 가져옵니다. 로컬에서는 `pnpm install --frozen-lockfile` 및 `pnpm dev`로 실행합니다. 정적 빌드는 `pnpm run build`이며 결과는 out/입니다. GitHub Actions가 이를 생성하고 배포하므로 직접 커밋하지 않습니다.

기존 UI, CSS, 애니메이션, 오디오 처리, 게임 데이터, 이미지 및 음원은 수정하지 않았습니다. 변경 사항은 정적 내보내기, public 에셋 경로, Pages 환경에서 Vercel Analytics 비활성화, 자동 배포 설정에 한정됩니다.

주의: 기존 의존성 버전 및 타입 검사 무시 설정을 유지합니다. 이 환경에서는 npm 레지스트리 접속이 차단되어 실제 Next.js 빌드 및 배포는 검증하지 못했습니다. GitHub Actions 결과를 확인하세요. 기존 Google Fonts 설정은 빌드 시 네트워크 연결을 필요로 합니다. 공개 전 모든 음악 및 이미지의 배포 권한을 확인하세요 (AUDIO_CREDITS.md 참고).
