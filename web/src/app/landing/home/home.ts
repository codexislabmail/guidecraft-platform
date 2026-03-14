import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent {
  constructor() { }

  showLiveDemo() {
    document.getElementById('demo-section')?.scrollIntoView({ behavior: 'smooth' });
  }

  startTourDemo() {
    alert('Tour demo would start here! In production, this would trigger the GuideCraft SDK tour.');
  }

  showBannerDemo() {
    const demoArea = document.getElementById('announcement-demo-area');
    if (demoArea) {
      demoArea.innerHTML = `
        <div class="bg-blue-100 border border-blue-300 text-blue-800 px-4 py-3 rounded-lg">
          <strong>Demo Banner:</strong> This is a sample banner announcement!
          <button onclick="this.parentElement.parentElement.innerHTML='Click buttons above to see announcement demos'" class="ml-4 text-blue-600 hover:text-blue-800">✕</button>
        </div>
      `;
    }
  }

  showModalDemo() {
    const demoArea = document.getElementById('announcement-demo-area');
    if (demoArea) {
      demoArea.innerHTML = `
        <div class="bg-white border border-gray-300 rounded-lg p-4 shadow-lg">
          <div class="flex justify-between items-center mb-2">
            <strong class="text-gray-900">Demo Modal</strong>
            <button onclick="this.parentElement.parentElement.parentElement.innerHTML='Click buttons above to see announcement demos'" class="text-gray-500 hover:text-gray-700">✕</button>
          </div>
          <p class="text-gray-600">This is a sample modal announcement with important information!</p>
        </div>
      `;
    }
  }

  showSlideoutDemo() {
    const demoArea = document.getElementById('announcement-demo-area');
    if (demoArea) {
      demoArea.innerHTML = `
        <div class="bg-green-100 border border-green-300 text-green-800 px-4 py-3 rounded-lg">
          <strong>Demo Slideout:</strong> This would slide in from the right side!
          <button onclick="this.parentElement.parentElement.innerHTML='Click buttons above to see announcement demos'" class="ml-4 text-green-600 hover:text-green-800">✕</button>
        </div>
      `;
    }
  }

  showTooltipDemo() {
    const demoArea = document.getElementById('announcement-demo-area');
    if (demoArea) {
      demoArea.innerHTML = `
        <div class="bg-yellow-100 border border-yellow-300 text-yellow-800 px-3 py-2 rounded-lg inline-block">
          <strong>Demo Tooltip:</strong> Quick tip information!
          <button onclick="this.parentElement.parentElement.innerHTML='Click buttons above to see announcement demos'" class="ml-2 text-yellow-600 hover:text-yellow-800">✕</button>
        </div>
      `;
    }
  }
}
